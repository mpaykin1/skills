// Original META implementation. No upstream code copied; no dependencies.
// Inspired by Wicked Engine's delayed visibility and Babylon.js optimistic queries.
// Standard WebGL2 depth, one opaque main-camera depth pass, conservative screen bounds.
export function projectOcclusionBounds(aabb, vp, width, height) {
  if (!aabb || aabb.length!==6 || !vp || vp.length!==16 ||
      !Array.from(aabb).every(Number.isFinite) || !Array.from(vp).every(Number.isFinite) ||
      !Number.isFinite(width) || !Number.isFinite(height) || width<1 || height<1 ||
      aabb[0]>aabb[3] || aabb[1]>aabb[4] || aabb[2]>aabb[5]) return null;
  let l=Infinity, r=-Infinity, b=Infinity, t=-Infinity, z=Infinity;
  for(let i=0;i<8;i++){
    const x=aabb[(i&1)?3:0], y=aabb[(i&2)?4:1], h=aabb[(i&4)?5:2];
    const c=[0,1,2,3].map(j=>vp[j]*x+vp[j+4]*y+vp[j+8]*h+vp[j+12]);
    if(!c.every(Number.isFinite)||c[3]<=1e-6||c[2]<=-c[3]+1e-6) return null;
    l=Math.min(l,c[0]/c[3]);r=Math.max(r,c[0]/c[3]);
    b=Math.min(b,c[1]/c[3]);t=Math.max(t,c[1]/c[3]);z=Math.min(z,c[2]/c[3]);
  }
  if(r<=-1||l>=1||t<=-1||b>=1||z>=1) return null;
  return new Float32Array([Math.max(-1,l-4/width),Math.max(-1,b-4/height),
    Math.min(1,r+4/width),Math.min(1,t+4/height),Math.max(-1,z-0.0001)]);
}
export function createOcclusionQueries(gl,{budget=32,capacity=256,confirmations=2,maxAge=8}={}){
  if(![budget,capacity,confirmations,maxAge].every(x=>Number.isInteger(x)&&x>0))throw new RangeError("invalid query limits");
  const target=gl?.ANY_SAMPLES_PASSED_CONSERVATIVE;
  const supported=target!==undefined&&typeof gl.createQuery==="function";
  const entries=new Map();let epoch,frame=0,used=0,dead=false,failed=false;
  const available=()=>supported&&!dead&&!failed&&!gl.isContextLost();
  function release(s){if(s.q){gl.deleteQuery(s.q);s.q=null;}}
  function invalidate(){for(const s of entries.values())release(s);entries.clear();}
  function beginFrame(revision){
    frame++;used=0;
    // Exact stable revision of camera, viewport, depth convention, occluders and candidate bounds.
    // Missing revision disables all skipping; stale results never cross revisions.
    if(revision==null||revision!==epoch||!available()){invalidate();epoch=revision;}
    if(!available()||revision==null)return;
    for(const [id,s] of entries){
      if(s.q){
        if(gl.getQueryParameter(s.q,gl.QUERY_RESULT_AVAILABLE)){
          const hit=!!gl.getQueryParameter(s.q,gl.QUERY_RESULT);
          release(s);s.last=frame;s.zeros=hit?0:s.zeros+1;
        } else if(frame-s.issued>maxAge){release(s);s.zeros=0;s.last=-Infinity;}
      }
      if(!s.q && frame-s.last>maxAge && frame-s.touched>maxAge)entries.delete(id);
    }
  }
  function visible(id){
    if(!available()||epoch==null)return true;
    const s=entries.get(id);if(!s)return true;
    s.touched=frame;
    return s.zeros<confirmations||frame-s.last>maxAge;
  }
  // drawProxy must render the projected rectangle with conservative nearest depth.
  // Host owns framebuffer/program/VAO and restores state; no color/depth writes.
  // Keep polling hidden objects too. If no proxy can be drawn, invalidate that object.
  function probe(id,rect,drawProxy){
    if(!available()||epoch==null)return false;
    if(!rect||rect.length!==5||!Array.from(rect).every(Number.isFinite)){
      const old=entries.get(id);if(old)release(old);entries.delete(id);return false;
    }
    let s=entries.get(id);
    if(s?.q||used>=budget)return false;
    if(!s){if(entries.size>=capacity)return false;s={q:null,zeros:0,last:-Infinity,touched:frame};entries.set(id,s);}
    if(gl.getQuery(target,gl.CURRENT_QUERY)||gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))return false;
    const q=gl.createQuery();if(!q)return false;
    let begun=false;
    try{
      gl.beginQuery(target,q);begun=true;drawProxy(rect);gl.endQuery(target);begun=false;
      s.q=q;s.issued=frame;s.touched=frame;used++;return true;
    }catch(e){
      if(begun)gl.endQuery(target);
      gl.deleteQuery(q);failed=true;invalidate();throw e;
    }
  }
  return {beginFrame,visible,probe,forget(id){const s=entries.get(id);if(s)release(s);entries.delete(id);},
    invalidate,dispose(){if(!dead){invalidate();dead=true;}},get supported(){return available();}};
}

// A concrete native proxy renderer. Call only with the host's main depth buffer bound,
// standard LESS/LEQUAL depth, no stencil/scissor/culling/polygon offset/sample coverage,
// rasterizer discard disabled, all color channels and depth writes disabled.
// The host must restore its program/VAO and render state after the proxy pass.
export function createOcclusionProxy(gl){
  const program=gl.createProgram(), shaders=[];
  let vao=null;
  function compile(type,src){
    const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  try{
    compile(gl.VERTEX_SHADER,`#version 300 es
    uniform vec4 uRect; uniform float uZ;
    void main(){vec2 corner=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));
      gl_Position=vec4(mix(uRect.xy,uRect.zw,corner),uZ,1.0);}`);
    compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float; out vec4 color;
    void main(){color=vec4(0.0);}`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    vao=gl.createVertexArray();
    if(!vao)throw new Error("proxy VAO unavailable");
    const rect=gl.getUniformLocation(program,"uRect"),depth=gl.getUniformLocation(program,"uZ");
    let dead=false;
    return {draw(box){if(dead)throw new Error("disposed");gl.useProgram(program);gl.bindVertexArray(vao);
      gl.uniform4f(rect,box[0],box[1],box[2],box[3]);gl.uniform1f(depth,box[4]);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);},
      dispose(){if(!dead){dead=true;gl.deleteVertexArray(vao);gl.deleteProgram(program);}}};
  }catch(e){if(vao)gl.deleteVertexArray(vao);gl.deleteProgram(program);throw e;}
  finally{for(const s of shaders)gl.deleteShader(s);}
}
