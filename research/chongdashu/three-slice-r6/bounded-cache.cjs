'use strict';
const {planThreeSlice,textureIdentity}=require('./three-slice.cjs');
// Accounted RGBA bytes, not engine/GPU resident memory. A lease protects canvases
// still used by active UI, and eviction occurs only after capacity preflight.
function createBoundedSliceCache({maxBytes,maxEntries=32,maxScratchBytes=maxBytes}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<4||!Number.isSafeInteger(maxScratchBytes)||maxScratchBytes<4||!Number.isSafeInteger(maxEntries)||maxEntries<1||maxEntries>128)throw Error('invalid cache cap');
 const m=new Map();let bytes=0;
 const size=(w,h)=>{const b=w*h*4;if(!Number.isSafeInteger(b)||b<4)throw Error('invalid byte footprint');return b};
 function acquire({source,style,createCanvas}){
  if(source.width!==style.sourceWidth||source.height!==style.sourceHeight)throw Error('source dimensions mismatch');
  const plan=planThreeSlice(style),cost=size(plan.canvas.width,plan.canvas.height),scratch=size(source.width,source.height);
  // Source readback is a separate scratch allocation; no huge input read or target canvas before validation.
  if(cost>maxBytes||scratch>maxScratchBytes)throw Error('texture budget exceeded');
  let decoded=source;if(typeof source.getContext!=='function'){if(scratch*2>maxScratchBytes)throw Error('decode scratch budget exceeded');decoded=createCanvas(source.width,source.height);const c=decoded.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(source,0,0);}
  const raw=decoded.getContext('2d').getImageData(0,0,decoded.width,decoded.height).data;
  const {key}=textureIdentity(raw,style);let entry=m.get(key),cached=!!entry;
  if(!entry){const evict=[];let b=bytes,n=m.size;
   for(const [k,e] of m){if(b+cost<=maxBytes&&n<maxEntries)break;if(e.refs===0){evict.push(k);b-=e.cost;n--;}}
   if(b+cost>maxBytes||n>=maxEntries)throw Error('cache pinned or budget exhausted');
   // Reserve by evicting inactive owned resources before creating the target.
   for(const k of evict){bytes-=m.get(k).cost;m.delete(k);}
   const canvas=createCanvas(plan.canvas.width,plan.canvas.height),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
   for(const r of plan.rects)ctx.drawImage(decoded,r.sx,r.sy,r.sw,r.sh,r.dx,r.dy,r.dw,r.dh);
   entry={canvas,cost,refs:0};m.set(key,entry);bytes+=cost;
  }
  m.delete(key);m.set(key,entry);entry.refs++;let released=false;
  return Object.freeze({key,canvas:entry.canvas,cached,release(){if(released)return false;released=true;entry.refs--;return true;}});
 }
 return {acquire,has:k=>m.has(k),clear(){for(const [k,e] of m)if(e.refs===0){bytes-=e.cost;m.delete(k)}},stats:()=>({bytes,entries:m.size,pinned:[...m.values()].filter(e=>e.refs>0).length,refs:[...m.values()].reduce((s,e)=>s+e.refs,0),maxBytes,maxEntries,maxScratchBytes})};
}
module.exports={createBoundedSliceCache};
