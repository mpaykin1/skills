// Specialized independent WebGL2 port of the MIT BoidCompute.compute neighbor calculation.
// Source: Sebastian Lague, Boids, fdda4db1368df92fbacd8a644bbe6dc61d705441.
// License in ../references/BOIDHELPER-MIT.txt. Does not claim arbitrary HLSL conversion.
export function neighborFragment(maxBoids=512){
 if(!Number.isInteger(maxBoids)||maxBoids<1||maxBoids>4096)throw new RangeError('maxBoids');
 return `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D positions;
uniform highp sampler2D directions;
uniform int count;
uniform float viewRadius;
uniform float avoidRadius;
layout(location=0) out vec4 headingCount;
layout(location=1) out vec4 centre;
layout(location=2) out vec4 separation;
void main(){
 int i=int(gl_FragCoord.x);
 headingCount=vec4(0.);centre=vec4(0.);separation=vec4(0.);
 if(i>=count)return;
 vec3 p=texelFetch(positions,ivec2(i,0),0).xyz;
 for(int j=0;j<${maxBoids};j++){
 if(j>=count)break;if(i==j)continue;
 vec3 q=texelFetch(positions,ivec2(j,0),0).xyz;
 vec3 off=q-p;float d2=dot(off,off);
 if(d2<viewRadius*viewRadius){
 headingCount.xyz+=texelFetch(directions,ivec2(j,0),0).xyz;headingCount.w+=1.;
 centre.xyz+=q;
 if(d2<avoidRadius*avoidRadius){
 if(d2>1e-10)separation.xyz-=off/d2;
 else{int axis=(min(i,j)+max(i,j))%3;separation[axis]+=i<j?-100.:100.;}
 }
 }
 }
}`;
}
export function neighborCPU(pos,dir,viewRadius,avoidRadius){
 const n=pos.length/3;
 if(!Number.isInteger(n)||n<1||dir.length!==pos.length||!Array.from(pos).every(Number.isFinite)||!Array.from(dir).every(Number.isFinite)||!Number.isFinite(viewRadius)||!Number.isFinite(avoidRadius)||viewRadius<=0||avoidRadius<0||avoidRadius>viewRadius)throw new RangeError('neighbor input');
 pos=Float32Array.from(pos);dir=Float32Array.from(dir);
 const fr=Math.fround, v2=fr(fr(viewRadius)*fr(viewRadius)), a2=fr(fr(avoidRadius)*fr(avoidRadius));
 const a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Float32Array(n*4);
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
 if(i===j)continue;let x=fr(pos[3*j]-pos[3*i]),y=fr(pos[3*j+1]-pos[3*i+1]),z=fr(pos[3*j+2]-pos[3*i+2]),d=fr(fr(fr(x*x)+fr(y*y))+fr(z*z));
 if(d>=v2)continue;
 for(let k=0;k<3;k++){a[4*i+k]+=dir[3*j+k];b[4*i+k]+=pos[3*j+k]}
 a[4*i+3]++;
 if(d<a2){
 if(d>1e-10){c[4*i]-=x/d;c[4*i+1]-=y/d;c[4*i+2]-=z/d}
 else c[4*i+(Math.min(i,j)+Math.max(i,j))%3]+=i<j?-100:100;
 }
 }
 return [a,b,c];
}
// Dedicated WebGL2 context only. Never run on shared game renderer state.
// Readback is explicit; benchmark against spatial hash before selecting this route.
export function computeNeighborsWebGL2(gl,pos,dir,viewRadius,avoidRadius){
 const n=pos.length/3;if(!Number.isInteger(n)||n<1||n>4096||dir.length!==pos.length||!Array.from(pos).every(Number.isFinite)||!Array.from(dir).every(Number.isFinite)||!Number.isFinite(viewRadius)||!Number.isFinite(avoidRadius)||viewRadius<=0||avoidRadius<0||avoidRadius>viewRadius)throw new RangeError('neighbor inputs');
 if(!gl?.getExtension('EXT_color_buffer_float')||gl.getParameter(gl.MAX_DRAW_BUFFERS)<3||gl.getParameter(gl.MAX_TEXTURE_SIZE)<n)throw new Error('float MRT unsupported; use CPU');
 const resources={shaders:[],textures:[],fb:null,program:null,vao:null};
 try{
  function shader(type,source){let s=gl.createShader(type);resources.shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
  let p=resources.program=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,neighborFragment(n)));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);resources.vao=gl.createVertexArray();gl.bindVertexArray(resources.vao);
  function tex(unit,raw){let t=gl.createTexture();resources.textures.push(t);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);let data=null;if(raw){data=new Float32Array(n*4);for(let i=0;i<n;i++)data.set([raw[i*3],raw[i*3+1],raw[i*3+2],0],i*4)}
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,n,1,0,gl.RGBA,gl.FLOAT,data);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
  tex(0,pos);tex(1,dir);for(const [k,v] of [['positions',0],['directions',1],['count',n]])gl.uniform1i(gl.getUniformLocation(p,k),v);
  gl.uniform1f(gl.getUniformLocation(p,'viewRadius'),viewRadius);gl.uniform1f(gl.getUniformLocation(p,'avoidRadius'),avoidRadius);
  resources.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,resources.fb);
  let outputs=[];for(let i=0;i<3;i++){let att=gl.COLOR_ATTACHMENT0+i;gl.framebufferTexture2D(gl.FRAMEBUFFER,att,gl.TEXTURE_2D,tex(i+2,null),0);outputs.push(att)}
  gl.drawBuffers(outputs);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('float MRT incomplete');
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.viewport(0,0,n,1);gl.drawArrays(gl.TRIANGLES,0,3);
  let result=outputs.map(att=>{gl.readBuffer(att);let data=new Float32Array(n*4);gl.readPixels(0,0,n,1,gl.RGBA,gl.FLOAT,data);return data});
  if(gl.getError()!==gl.NO_ERROR)throw new Error('neighbor pass GL error');return result;
 } finally {gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.useProgram(null);for(const x of resources.textures)gl.deleteTexture(x);for(const x of resources.shaders)gl.deleteShader(x);if(resources.fb)gl.deleteFramebuffer(resources.fb);if(resources.program)gl.deleteProgram(resources.program);if(resources.vao)gl.deleteVertexArray(resources.vao);}
}
