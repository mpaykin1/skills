// Additive diagnostic: no scene, lighting, camera or collisions changed.
const __diag = window.__A02boot = {events:[], framesChecked:0, firstNonempty:null};
function __mark(label, data={}) {
 const row={label,ms:performance.now(),...data}; __diag.events.push(row);
 console.info("A02_BOOT "+JSON.stringify(row));
}
function __measure(label, fn) {__mark(label+".begin"); try{const value=fn(); __mark(label+".end",label.startsWith("clock.")?{triangles:value?.clockTriangles??value?.terrain?.clockTriangles,pairs:value?.pairs??value?.terrain?.pairs,minGap:value?.minimumGapAfter??value?.verify?.minimumGapAfter}:label==="route.sample"?{samples:value?.samples,hits:value?.collisionHits,minDist:value?.minCenterDistance}:{}); return value}
 catch(e){__mark(label+".error",{error:String(e)});throw e}}
function __frameStats(bytes,w,h,calls,triangles) {
 let occupied=new Set(),lo=255,hi=0,n=0;
 for(let y=0;y<32;y++){let yy=Math.min(h-1,Math.floor((y+0.5)*h/32));
 for(let x=0;x<32;x++){let xx=Math.min(w-1,Math.floor((x+0.5)*w/32)),i=4*(yy*w+xx);
 let r=bytes[i],g=bytes[i+1],b=bytes[i+2];if(bytes[i+3]===0)continue;
 occupied.add((r>>3)*1024+(g>>3)*32+(b>>3));let Y=(54*r+183*g+19*b)/256;lo=Math.min(lo,Y);hi=Math.max(hi,Y);n++;}}
 const span=n?hi-lo:0;
 return {nonempty:calls>0&&triangles>0&&n>=512&&occupied.size>=8&&span>=12, bins:occupied.size, samples:n,span,calls,triangles};
}
function __checkFrame(renderer){
 if(__diag.firstNonempty||__diag.framesChecked>=3)return;
 const gl=renderer.getContext();__diag.framesChecked++;
 if(gl.isContextLost()||gl.getParameter(gl.FRAMEBUFFER_BINDING)!==null){__mark("frame.unavailable");return}
 let w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;if(w<=0||h<=0){__mark("frame.zeroSize");return}
 const image=new Uint8Array(w*h*4);__mark("readPixels.begin");
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,image);
 const q=__frameStats(image,w,h,renderer.info.render.calls,renderer.info.render.triangles);
 if(q.nonempty)__diag.firstNonempty={time:performance.now(),...q};
 __mark(q.nonempty?"frame.nonempty":"frame.blank",{w,h,...q});
}
__mark("entry.begin");
function __wrapBeforeRender(obj,label) {
 const original=obj.onBeforeRender;
 if(typeof original!=="function")throw Error("missing pinned reflector hook");
 obj.onBeforeRender=function(...args){
 const invoke=()=>original.apply(this,args);
 return __diag.framesChecked?invoke():__measure(label,invoke);
 };
}
