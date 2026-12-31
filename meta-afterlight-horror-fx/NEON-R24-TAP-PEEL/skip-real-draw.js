/* Diagnostic-only interception of actual GPU spark draw. Preserve a2=true, realSparks=true,
   all legacy fallback discard conditions, source geometry and framebuffer. No shader edits. */
(()=>{
 const p=WebGL2RenderingContext.prototype,shaderSources=new WeakMap(),attached=new WeakMap(),locNames=new WeakMap();
 const source=p.shaderSource,attach=p.attachShader,location=p.getUniformLocation,uniform=p.uniform1f,draw=p.drawArraysInstanced;
 p.shaderSource=function(shader,s){shaderSources.set(shader,s);return source.call(this,shader,s);};
 p.attachShader=function(program,shader){let a=attached.get(program)||[];a.push(shader);attached.set(program,a);return attach.call(this,program,shader);};
 p.getUniformLocation=function(program,name){const x=location.call(this,program,name);if(x)locNames.set(x,name);return x;};
 window.__diagSkipRealParticles=false;window.__diagParticleAudit={calls:[],uniforms:[]};
 window.__diagResetParticleAudit=()=>{window.__diagParticleAudit={calls:[],uniforms:[]};};
 p.uniform1f=function(l,v){if(l&&locNames.get(l)==='realSparks')window.__diagParticleAudit.uniforms.push(v);return uniform.call(this,l,v);};
 p.drawArraysInstanced=function(mode,first,count,instances){
  const program=this.getParameter(this.CURRENT_PROGRAM),sources=(attached.get(program)||[]).map(s=>shaderSources.get(s)||'');
  const match=sources.some(s=>s.includes('fade=(1.-clamp(a/v.w,0.,1.))')&&s.includes('gl_VertexID'))&&sources.some(s=>s.includes('color=vec4(c,a);emission=vec4(pow(c,vec3(2.2))*3.2,a);'));
  if(match){const skip=!!window.__diagSkipRealParticles;window.__diagParticleAudit.calls.push({mode,first,count,instances,skip,blend:this.isEnabled(this.BLEND),depthWrite:this.getParameter(this.DEPTH_WRITEMASK),src:this.getParameter(this.BLEND_SRC_RGB),dst:this.getParameter(this.BLEND_DST_RGB)});if(skip)return;}
  return draw.call(this,mode,first,count,instances);
 };
})();
