
(() => {
 const q=window.__vqa={draw:0,gets:0,ticks:0,framesWithDraw:0,requests:new Map(),next:0,ms:0,real:!FIXED,gl:null,helper:null,contexts:new Set()};
 for(const c of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext]) if(c){
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){
   if(!Object.hasOwn(c.prototype,name))continue;
   const prev=c.prototype[name];c.prototype[name]=function(...args){const v=prev.apply(this,args);if(this===q.gl)q.draw++;return v}
  }
 }
 const orig=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);
 function tick(fn,t){let n=q.draw; q.ticks++;try{return fn(t)}finally{if(q.draw>n)q.framesWithDraw++}}
 window.requestAnimationFrame=(fn)=>{if(q.real)return orig(t=>tick(fn,t));let id=++q.next;q.requests.set(id,fn);return id};
 window.cancelAnimationFrame=id=>q.real?cancel(id):q.requests.delete(id);
 q.step=(n)=>{if(q.real)throw Error('natural run');for(let i=0;i<n;i++){
  q.ms+=1000/60;let batch=Array.from(q.requests.values());q.requests.clear();
  if(!batch.length)throw Error('no animation callback');for(let fn of batch)tick(fn,q.ms)}};
 q.pixel=async()=>{let g=q.gl;if(!g||g.isContextLost())throw Error('no live WebGL');
  let b=new Uint8Array(g.drawingBufferWidth*g.drawingBufferHeight*4);g.readPixels(0,0,g.drawingBufferWidth,g.drawingBufferHeight,g.RGBA,g.UNSIGNED_BYTE,b);
  let colors=new Set();for(let i=0;i<b.length;i+=4)colors.add((b[i]*256+b[i+1])*256+b[i+2]);
  let d=new Uint8Array(await crypto.subtle.digest('SHA-256',b));return {sha256:[...d].map(v=>v.toString(16).padStart(2,'0')).join(''),w:g.drawingBufferWidth,h:g.drawingBufferHeight,colors:colors.size}};
})();

