// Test-only: inject the exported function on an owned WebGL2 test canvas. No production hook.
function hook(){
 const gl=document.querySelector('canvas').getContext('webgl2'),calls={};let mode='native',fb=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),prog=gl.getParameter(gl.CURRENT_PROGRAM),n=0;const ids=new WeakMap(),locs=new WeakMap(),id=x=>{if(x===null)return 'screen';if(!ids.has(x))ids.set(x,'rt'+(++n));return ids.get(x)},get=(o,k)=>o[k].bind(o),up=get(gl,'useProgram'),bf=get(gl,'bindFramebuffer'),u=get(gl,'uniform1f');
 gl.useProgram=(p)=>{up(p);prog=p};gl.bindFramebuffer=(t,f)=>{bf(t,f);if(t===gl.FRAMEBUFFER||t===gl.DRAW_FRAMEBUFFER)fb=f;};
 for(const fn of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){
 const orig=get(gl,fn);gl[fn]=function(...args){if(!prog)return orig(...args);if(!locs.has(prog))locs.set(prog,gl.getUniformLocation(prog,'metaPaveOn'));const l=locs.get(prog);if(l===null)return orig(...args);
 const target=id(fb),vp=Array.from(gl.getParameter(gl.VIEWPORT)),gs=gl.getUniform(prog,l),sig=[target,vp[2]+'x'+vp[3],fn,args[1]].join(':');calls[sig]=(calls[sig]||0)+1;
 const suppress= mode==='alloff'||(mode==='screenonly'&&fb!==null)||(mode==='rtonly'&&fb===null)||(mode.startsWith('only:')&&target!==mode.slice(5));
 if(!suppress)return orig(...args);u(l,0);try{return orig(...args)}finally{u(l,gs)}
 };}
 window.w05set=m=>{mode=m;for(const k of Object.keys(calls))delete calls[k]};window.w05stats=()=>({...calls});return true;
}
module.exports=hook;
