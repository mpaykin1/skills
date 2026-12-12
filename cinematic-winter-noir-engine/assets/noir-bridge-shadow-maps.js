// N059 depth maps: cache static portal lights, render moving headlights only near bridge.
function createBridgeShadowSystem(gl,V,program,draws,roadCenter,bridgeDeckY,matmul,persp,view){
 const size=512,depthProgram=program(V,`#version 300 es
 precision highp float;void main(){}`);
 const u=n=>gl.getUniformLocation(depthProgram,n),targets=[];
 for(let i=0;i<4;i++){
  const tex=gl.createTexture(),fbo=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('bridge shadow framebuffer '+i);
  targets.push({tex,fbo,vp:new Float32Array(16)});
 }
 const lamps=[36.75,52.25].map(z=>[roadCenter(z),bridgeDeckY(z)+4.80,z]);
 let baked=false,active=false,staticPasses=0,dynamicPasses=0;
 const draw=(i,eye,to,fov,far)=>{
  const t=targets[i];t.vp=matmul(persp(fov,1,.15,far),view(eye,to));
  gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.viewport(0,0,size,size);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
  gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depthProgram);gl.uniformMatrix4fv(u('vp'),false,t.vp);
  gl.uniform1i(u('trussInstanced'),1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.1,1.5);
  for(const d of draws){gl.bindVertexArray(d.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,d.vertices,d.instances);}
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindVertexArray(null);
 };
 function update(traffic,yaw){
  if(!baked){for(let i=0;i<2;i++){const l=lamps[i];draw(i,l,[l[0],l[1]-5,l[2]+.04],1.76,17);staticPasses++;}baked=true;}
  active=traffic[2]>=26&&traffic[2]<=92;
  if(active){const c=Math.cos(yaw),sn=Math.sin(yaw);for(let i=0;i<2;i++){const x=i===0?-.611:.611,z=-2.25;
   const l=[traffic[0]+c*x-sn*z,traffic[1]+.59,traffic[2]+sn*x+c*z];
   draw(i+2,l,[l[0]+sn*8,l[1]-1.04,l[2]-c*8],.97,30);dynamicPasses++;
  }}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 function bind(p){for(let i=0;i<4;i++){gl.activeTexture(gl.TEXTURE0+3+i);gl.bindTexture(gl.TEXTURE_2D,targets[i].tex);gl.uniform1i(gl.getUniformLocation(p,'bridgeShadow'+i),3+i);gl.uniformMatrix4fv(gl.getUniformLocation(p,'bridgeVP'+i),false,targets[i].vp);}
  gl.uniform3fv(gl.getUniformLocation(p,'bridgeLamp0'),lamps[0]);gl.uniform3fv(gl.getUniformLocation(p,'bridgeLamp1'),lamps[1]);gl.uniform1i(gl.getUniformLocation(p,'bridgeMovingActive'),+active);gl.activeTexture(gl.TEXTURE0);
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {update,bind,stats:()=>({staticPasses,dynamicPasses,active,mapSize:size,casters:'actual instanced steel truss geometry'})};
}
