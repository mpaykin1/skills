// MIT-derived Gaussian coefficients and progressive blur: Three.js r185 UnrealBloomPass.
// This raw WebGL2 adapter preserves the original LDR scene and uses a separate
// depth-resolved HDR emission attachment. It is NOT a full linear-HDR scene renderer.
function createSelectiveBloom(gl,program,SV){
 const supported=!!gl.getExtension('EXT_color_buffer_float'), vao=gl.createVertexArray();
 const mirror=gl.createTexture(), main=gl.createTexture(), levels=[], kernels=[3,5,7];
 let enabled=supported,width=0,height=0,mirrorWidth=0,mirrorHeight=0,passes=0;
 const fs='precision highp float;in vec2 uv;out vec4 color;uniform sampler2D src;';
 const extract=supported?program(SV,fs+'void main(){vec3 c=max(vec3(0),texture(src,uv).rgb);float l=dot(c,vec3(.2126,.7152,.0722));color=vec4(c*smoothstep(.12,.30,l),1.);}'):null;
 const blur=supported?kernels.map(k=>{
  const coef=Array.from({length:k},(_,i)=>.39894*Math.exp(-.5*i*i/((k/3)**2))/(k/3));
  return program(SV,fs+'uniform vec2 offset;const float weights['+k+']=float['+k+']('+coef.map(x=>x.toFixed(9)).join(',')+');void main(){vec3 s=texture(src,uv).rgb*weights[0];float w=weights[0];for(int i=1;i<'+k+';i++){vec2 d=offset*float(i);s+=(texture(src,uv+d).rgb+texture(src,uv-d).rgb)*weights[i];w+=2.*weights[i];}color=vec4(s/w,1.);}')
 }):[];
 function alloc(t,w,h){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);for(let [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
 function target(w,h){let t=gl.createTexture(),f=gl.createFramebuffer();alloc(t,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.deleteTexture(t);gl.deleteFramebuffer(f);throw Error('half float bloom target incomplete')}return {t,f,w,h}}
 let bright=null;
 function disposeTarget(t){if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f)}}
 function detach(f){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,null,0)}
 function resize(w,h,rw,rh,fb,rfb){
  width=w;height=h;mirrorWidth=rw;mirrorHeight=rh;if(!enabled)return;
  gl.activeTexture(gl.TEXTURE0);
  try{
   for(const [t,f,tw,th] of [[main,fb,w,h],[mirror,rfb,rw,rh]]){alloc(t,tw,th);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('HDR emission framebuffer incomplete')}
   disposeTarget(bright);for(let v of levels)for(let t of v)disposeTarget(t);levels.length=0;
   let x=Math.max(1,Math.round(w/2)),y=Math.max(1,Math.round(h/2));bright=target(x,y);
   for(let k of kernels){levels.push([target(x,y),target(x,y)]);x=Math.max(1,Math.round(x/2));y=Math.max(1,Math.round(y/2))}
  }catch(e){enabled=false;detach(fb);detach(rfb);disposeTarget(bright);bright=null;for(let v of levels)for(let t of v)disposeTarget(t);levels.length=0;}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 function select(on){gl.drawBuffers(on&&enabled?[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]:[gl.COLOR_ATTACHMENT0]);if(on&&enabled)gl.clearBufferfv(gl.COLOR,1,new Float32Array(4))}
 function draw(p,src,dst,offset){gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.useProgram(p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform1i(gl.getUniformLocation(p,'src'),0);if(offset)gl.uniform2fv(gl.getUniformLocation(p,'offset'),offset);gl.drawArrays(gl.TRIANGLES,0,3);passes++}
 function run(){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(vao);passes=0;draw(extract,main,bright);let input=bright;
  for(let i=0;i<levels.length;i++){let [a,b]=levels[i];draw(blur[i],input.t,a,[1/a.w,0]);draw(blur[i],a.t,b,[0,1/b.h]);input=b}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 function sample(f,w,h){const prev=gl.getParameter(gl.FRAMEBUFFER_BINDING),data=new Float32Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.readBuffer(gl.COLOR_ATTACHMENT1);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,data);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.FRAMEBUFFER,prev);let max=0,n=0,sum=[0,0,0];for(let i=0;i<data.length;i+=4){let m=Math.max(data[i],data[i+1],data[i+2]);max=Math.max(max,m);if(m>.001)n++;for(let k=0;k<3;k++)sum[k]+=data[i+k]}return {max,n,sum,pixels:w*h}}
 return {get supported(){return enabled},main,mirror,resize,select,run,texture:i=>levels[i]?.[1].t,read:(f,ref)=>enabled?sample(f,ref?mirrorWidth:width,ref?mirrorHeight:height):null,audit:()=>({supported:enabled,width,height,mirrorWidth,mirrorHeight,mips:levels.map(x=>[x[0].w,x[0].h]),passes,textureBytes:enabled?8*(width*height+mirrorWidth*mirrorHeight+bright.w*bright.h+levels.reduce((a,l)=>a+2*l[0].w*l[0].h,0)):0})}
}
