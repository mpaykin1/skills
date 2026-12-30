// Independent WebGL2 implementation. See UPSTREAM.md for reviewed permissive reference algorithms.
// Camera reprojection only; does not estimate object motion or synthesize new simulation frames.
const VERT=`#version 300 es
void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(q*2.-1.,0.,1.);}
`;
const FRAG=`#version 300 es
precision highp float; uniform sampler2D oldColor,oldDepth;
uniform mat4 oldVP,invOldVP,newVP,invNewVP;
uniform vec3 oldEye,newEye;uniform vec2 size;uniform bool translated;
uniform float nearPlane,farPlane;
layout(location=0) out vec4 result;
vec3 projectTo(mat4 p,vec3 v){vec4 m=p*vec4(v,1.);return m.xyz/m.w*.5+.5;}
vec3 unprojectAt(mat4 invP,vec2 u,float d){vec4 m=invP*vec4(u*2.-1.,d*2.-1.,1.);return m.xyz/m.w;}
float depthAt(vec2 u){return texture(oldDepth,u).r;}
float zLinear(float d){return nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));}
bool inside(vec2 u){return all(greaterThan(u,.5/size))&&all(lessThan(u,1.-.5/size));}
void main(){
 vec2 dst=gl_FragCoord.xy/size;
 vec3 ray=normalize(unprojectAt(invNewVP,dst,1.)-newEye);
 vec3 oldRotated=projectTo(oldVP,oldEye+ray*20.);
 vec2 u=oldRotated.xy;
 bool valid=inside(u);
 if(valid && translated){
  // Project the point at the source sample's range onto the target ray, then seek its source footprint.
  // Five bounded inverse-lookup iterations are deliberately not a hole-filling substitute.
  for(int i=0;i<5;i++){
   float d=depthAt(u);
   if(d>.999999){break;}
   vec3 p=unprojectAt(invOldVP,u,d);
   float along=dot(p-newEye,ray);
   if(along<=0.){valid=false;break;}
   vec2 nxt=projectTo(oldVP,newEye+ray*along).xy;
   if(!inside(nxt)){valid=false;break;}
   u=nxt;
  }
 }
 if(valid){
  float d=depthAt(u);
  vec3 wrld=unprojectAt(invOldVP,u,d);
  vec3 dstProjected=projectTo(newVP,wrld);
  // Sky is an infinite directional background, not finite world geometry.
  bool sky=d>.999999;
  if(sky)dstProjected=vec3(dst,1.);
  float err=length((dstProjected.xy-dst)*size);
  valid=err<1.5 && dstProjected.z>=0. && dstProjected.z<=1.;
  // When translated, an uncertain depth silhouette could hide an unseen surface.
  // Never smear it into a fictitious geometry fill; let the original renderer recover the frame.
  if(translated){
   float z=zLinear(d),tol=max(.025,.025*z);
   for(int i=0;i<4;i++){
    vec2 stepUV=(i==0?vec2(2,0):i==1?vec2(-2,0):i==2?vec2(0,2):vec2(0,-2))/size;
    if(!inside(u+stepUV)||abs(zLinear(depthAt(u+stepUV))-z)>tol)valid=false;
   }
  }
  if(valid){
   result=vec4(texture(oldColor,u).rgb,1.);
   gl_FragDepth=dstProjected.z;
   return;
  }
 }
 result=vec4(0.,0.,0.,0.);gl_FragDepth=1.;
}`;
export const WARP_LIMITS=Object.freeze({overscan:1.12,maxFrameAgeMs:50,maxTranslation:.08,maxAngleDeg:4,maxUncertain:0,near:.12,far:400});
export function frameWarpReject({ageMs,sameWorld,reflectionEnabled,translation,angleDeg,overscan=WARP_LIMITS.overscan}){
 if(!sameWorld)return 'changed-world';
 if(reflectionEnabled)return 'view-dependent-reflections';
 if(!Number.isFinite(ageMs)||ageMs<0||ageMs>WARP_LIMITS.maxFrameAgeMs)return 'pose-age';
 if(!Number.isFinite(translation)||translation<0||translation>WARP_LIMITS.maxTranslation)return 'translation-limit';
 if(!Number.isFinite(angleDeg)||angleDeg<0||angleDeg>WARP_LIMITS.maxAngleDeg)return 'rotation-limit';
 if(!Number.isFinite(overscan)||overscan<1||overscan>1.25)return 'overscan-range';
 return null;
}
export function createFrameWarp(gl) {
 if(!gl||typeof gl.blitFramebuffer!=='function')throw Error('WebGL2 required');
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const p=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.deleteShader(vs);gl.deleteShader(fs);
 const U=Object.fromEntries(['oldColor','oldDepth','oldVP','invOldVP','newVP','invNewVP','oldEye','newEye','size','translated','nearPlane','farPlane'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const vao=gl.createVertexArray(),fb=gl.createFramebuffer(),color=gl.createTexture(),depth=gl.createTexture();let w=0,h=0,stamp=null,rgba=null;
 const ensure=(W,H)=>{if(W===w&&H===h)return;w=W;h=H;stamp=null;rgba=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 for(const [t,i,f,y,a] of [[color,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.COLOR_ATTACHMENT0],[depth,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.DEPTH_ATTACHMENT]]){
 gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,y,null);for(const x of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,x,gl.NEAREST);for(const x of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,x,gl.CLAMP_TO_EDGE);gl.framebufferTexture2D(gl.FRAMEBUFFER,a,gl.TEXTURE_2D,t,0);}
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('warp source framebuffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);};
 const cameraCopy=c=>({vp:new Float32Array(c.vp),inverseVP:new Float32Array(c.inverseVP),eye:[...c.eye]});
 return {capture({sourceFramebuffer,width,height,camera,worldKey,poseTimestamp}){ensure(width,height);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sourceFramebuffer);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);stamp={camera:cameraCopy(camera),worldKey,poseTimestamp};},
 reproject({targetFramebuffer,width,height,camera,worldKey,latestTimestamp,angleDeg,overscan,reflectionEnabled,diagnosticRaw=false}){
 if(!stamp||w!==width||h!==height)return {accepted:false,reason:'missing-or-resized-source'};
 const old=stamp.camera,ageMs=latestTimestamp-stamp.poseTimestamp,translation=Math.hypot(...camera.eye.map((x,i)=>x-old.eye[i])),policy=frameWarpReject({ageMs,sameWorld:worldKey===stamp.worldKey,reflectionEnabled,translation,angleDeg,overscan});
 if(policy&&!diagnosticRaw)return {accepted:false,reason:policy,ageMs,translation,angleDeg};
 gl.bindFramebuffer(gl.FRAMEBUFFER,targetFramebuffer);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.ALWAYS);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.useProgram(p);gl.bindVertexArray(vao);
 for(const [k,v] of Object.entries({oldVP:old.vp,invOldVP:old.inverseVP,newVP:camera.vp,invNewVP:camera.inverseVP}))gl.uniformMatrix4fv(U[k],false,v);
 gl.uniform3fv(U.oldEye,old.eye);gl.uniform3fv(U.newEye,camera.eye);gl.uniform2f(U.size,w,h);gl.uniform1f(U.nearPlane,WARP_LIMITS.near);gl.uniform1f(U.farPlane,WARP_LIMITS.far);gl.uniform1i(U.translated,translation>1e-5?1:0);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,color);gl.uniform1i(U.oldColor,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(U.oldDepth,1);
 gl.finish();const t=performance.now();gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();const drawMs=performance.now()-t;
 // Diagnostic conservative validation. Synchronous readback cost is recorded separately,
 // not hidden in GPU time. It must be replaced by a validated nonblocking reduction before claiming speed.
 const a=performance.now();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);let uncertain=0;for(let j=3;j<rgba.length;j+=4)if(rgba[j]!==255)uncertain++;const validationMs=performance.now()-a;
 gl.depthFunc(gl.LESS);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 return {accepted:!policy&&uncertain<=WARP_LIMITS.maxUncertain,reason:policy||(uncertain?'disocclusion-or-overscan':'reprojected'),uncertain,total:w*h,drawMs,validationMs,ageMs,translation,angleDeg,readbackIsBlocking:true};},
 clear(){stamp=null;},dispose(){gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteFramebuffer(fb);gl.deleteProgram(p);gl.deleteVertexArray(vao);stamp=null;}};
}
