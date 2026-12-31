/* Read-only diagnostic instrumentation. No candidate shader/mask replacement. */
(() => {
 const proto=WebGL2RenderingContext.prototype, original=proto.readPixels;
 window.__diagFbos=[]; window.__diagCapture=false;
 proto.readPixels=function(...args){
  if(window.__diagCapture){
   const f=this.getParameter(this.READ_FRAMEBUFFER_BINDING);
   const depth=f?this.getFramebufferAttachmentParameter(this.READ_FRAMEBUFFER,this.DEPTH_ATTACHMENT,this.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME):null;
   window.__diagFbos.push({fbo:f,depth,width:args[2],height:args[3]});
  }
  return original.apply(this,args);
 };
 window.__diagReadDepth=(index,coords)=>{
  const g=document.getElementById('world').getContext('webgl2'),entry=window.__diagFbos[index];
  if(!entry?.depth)throw Error('missing source depth object');
  if(!coords.length)return [];
  const old={draw:g.getParameter(g.DRAW_FRAMEBUFFER_BINDING),read:g.getParameter(g.READ_FRAMEBUFFER_BINDING),program:g.getParameter(g.CURRENT_PROGRAM),vao:g.getParameter(g.VERTEX_ARRAY_BINDING),viewport:g.getParameter(g.VIEWPORT),active:g.getParameter(g.ACTIVE_TEXTURE),mask:g.getParameter(g.COLOR_WRITEMASK),depthMask:g.getParameter(g.DEPTH_WRITEMASK)};
  const caps=[g.BLEND,g.DEPTH_TEST,g.CULL_FACE,g.SCISSOR_TEST,g.DITHER],enabled=caps.map(x=>g.isEnabled(x));
  g.activeTexture(g.TEXTURE0);old.texture0=g.getParameter(g.TEXTURE_BINDING_2D);
  let program=null,vs=null,fs=null,fb=null,rt=null,vao=null;
  try{
   function shader(type,src){const x=g.createShader(type);g.shaderSource(x,src);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x;}
   vs=shader(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.); }');
   fs=shader(g.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp int;uniform highp sampler2D d;uniform ivec2 p['+coords.length+'];layout(location=0)out vec4 c;void main(){float v=texelFetch(d,p[int(gl_FragCoord.x)],0).r;uint k=uint(round(clamp(v,0.,1.)*16777215.));c=vec4(float((k>>16u)&255u),float((k>>8u)&255u),float(k&255u),255.)/255.;}');
   program=g.createProgram();g.attachShader(program,vs);g.attachShader(program,fs);g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
   fb=g.createFramebuffer();rt=g.createTexture();g.bindTexture(g.TEXTURE_2D,rt);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,coords.length,1,0,g.RGBA,g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,rt,0);
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('depth diagnostic FBO incomplete');
   caps.forEach(x=>g.disable(x));g.depthMask(false);g.colorMask(true,true,true,true);g.viewport(0,0,coords.length,1);g.useProgram(program);g.bindTexture(g.TEXTURE_2D,entry.depth);g.uniform1i(g.getUniformLocation(program,'d'),0);g.uniform2iv(g.getUniformLocation(program,'p[0]'),Int32Array.from(coords.flat()));vao=g.createVertexArray();g.bindVertexArray(vao);g.drawArrays(g.TRIANGLES,0,3);const rgba=new Uint8Array(coords.length*4);g.readPixels(0,0,coords.length,1,g.RGBA,g.UNSIGNED_BYTE,rgba);const err=g.getError();if(err)throw Error('depth diagnostic GL '+err);
   return coords.map((p,i)=>({p,depth24:rgba[4*i]*65536+rgba[4*i+1]*256+rgba[4*i+2],alpha:rgba[4*i+3]}));
  }finally{
   g.bindFramebuffer(g.DRAW_FRAMEBUFFER,old.draw);g.bindFramebuffer(g.READ_FRAMEBUFFER,old.read);g.useProgram(old.program);g.bindVertexArray(old.vao);g.viewport(...old.viewport);g.colorMask(...old.mask);g.depthMask(old.depthMask);caps.forEach((x,i)=>enabled[i]?g.enable(x):g.disable(x));g.bindTexture(g.TEXTURE_2D,old.texture0);g.activeTexture(old.active);
   if(vao)g.deleteVertexArray(vao);if(rt)g.deleteTexture(rt);if(fb)g.deleteFramebuffer(fb);if(program)g.deleteProgram(program);if(vs)g.deleteShader(vs);if(fs)g.deleteShader(fs);
  }
 };
})();
