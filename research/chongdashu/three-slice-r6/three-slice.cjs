'use strict';
const crypto=require('node:crypto');
function planThreeSlice({sourceWidth,sourceHeight,rowY,frameHeight,left,center,right,width,height}){
 const int=x=>Number.isSafeInteger(x)&&x>=0&&x<=16384;
 if(![sourceWidth,sourceHeight,rowY,frameHeight,width,height].every(int)||!sourceWidth||!sourceHeight||!frameHeight||!width||!height||rowY+frameHeight>sourceHeight)throw Error('invalid dimensions');
 const r=[left,center,right];for(const p of r)if(!p||!int(p.x)||!int(p.w)||!p.w||p.x+p.w>sourceWidth)throw Error('invalid slice');
 if(left.x+left.w>center.x||center.x+center.w>right.x)throw Error('slice order/overlap');
 const l=Math.max(1,Math.round(left.w*height/frameHeight)),rr=Math.max(1,Math.round(right.w*height/frameHeight)),m=width-l-rr;if(m<1)throw Error('target too narrow');
 return {canvas:{width,height},smoothing:false,rects:r.map((p,i)=>({sx:p.x,sy:rowY,sw:p.w,sh:frameHeight,dx:[0,l,l+m][i],dy:0,dw:[l,m,rr][i],dh:height}))};
}
function textureIdentity(sourceRGBA,style){
 if(!ArrayBuffer.isView(sourceRGBA)||sourceRGBA.byteLength!==style.sourceWidth*style.sourceHeight*4)throw Error('source RGBA identity mismatch');
 const sourceHash=crypto.createHash('sha256').update(new Uint8Array(sourceRGBA.buffer,sourceRGBA.byteOffset,sourceRGBA.byteLength)).digest('hex');
 const plan=planThreeSlice(style),layout=JSON.stringify({version:1,sourceWidth:style.sourceWidth,sourceHeight:style.sourceHeight,plan});return {key:'meta3slice:'+sourceHash+':'+crypto.createHash('sha256').update(layout).digest('hex'),plan};
}
function createThreeSliceCache(maxEntries=32){
 if(!Number.isSafeInteger(maxEntries)||maxEntries<1||maxEntries>128)throw Error('invalid cache budget');const m=new Map();return {has:k=>m.has(k),get(k){const v=m.get(k);if(v){m.delete(k);m.set(k,v);}return v;},set(k,v){m.delete(k);m.set(k,v);while(m.size>maxEntries)m.delete(m.keys().next().value);},clear:()=>m.clear(),get size(){return m.size;}};
}
function drawThreeSlice({source,style,createCanvas,cache}){
 if(source.width!==style.sourceWidth||source.height!==style.sourceHeight)throw Error('source dimensions mismatch');
 const plan=planThreeSlice(style);let decoded=source;
 if(typeof source.getContext!=='function'){decoded=createCanvas(source.width,source.height);const dc=decoded.getContext('2d');dc.imageSmoothingEnabled=false;dc.drawImage(source,0,0);}
 const sourceRGBA=decoded.getContext('2d').getImageData(0,0,decoded.width,decoded.height).data;
 const {key}=textureIdentity(sourceRGBA,style);if(cache?.has(key))return {key,canvas:cache.get(key),cached:true};
 const c=createCanvas(plan.canvas.width,plan.canvas.height),ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
 for(const r of plan.rects)ctx.drawImage(decoded,r.sx,r.sy,r.sw,r.sh,r.dx,r.dy,r.dw,r.dh);
 if(cache)cache.set(key,c);return {key,canvas:c,cached:false};
}
module.exports={planThreeSlice,textureIdentity,createThreeSliceCache,drawThreeSlice};
