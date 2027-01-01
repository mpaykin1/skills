'use strict';const fs=require('fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
const {drawThreeSlice}=require('./three-slice.cjs');const {createBoundedSliceCache}=require('./bounded-cache.cjs');
const src=createCanvas(18,14),c=src.getContext('2d'),im=c.createImageData(18,14);for(let i=0;i<im.data.length;i+=4)im.data.set([(i*13)%255,(i*5)%255,90+(i%150),(i*17)%255],i);c.putImageData(im,0,0);
const style={sourceWidth:18,sourceHeight:14,rowY:0,frameHeight:7,left:{x:0,w:5},center:{x:5,w:8},right:{x:13,w:5},width:42,height:7};
const bytes=x=>Buffer.from(x.getContext('2d').getImageData(0,0,x.width,x.height).data),cache=createBoundedSliceCache({maxBytes:3000,maxEntries:3,maxScratchBytes:3000});let creates=0,checked=0,oversize=0,pinned=0;
const make=(w,h)=>{creates++;return createCanvas(w,h)},acquire=(width,rowY=0)=>cache.acquire({source:src,style:{...style,width,rowY},createCanvas:make});
const old=drawThreeSlice({source:src,style,createCanvas});const a=acquire(42),b=acquire(42);assert(a.canvas===b.canvas&&b.cached);assert.deepEqual(bytes(a.canvas),bytes(old.canvas));checked+=42*7;
const d=acquire(49,7),pre=cache.stats();assert(pre.pinned===2&&pre.refs===3&&pre.bytes===2548);
let n=creates;assert.throws(()=>acquire(45),/pinned/);assert.equal(creates,n);assert.deepEqual(cache.stats(),pre);pinned++;
assert.throws(()=>acquire(16384),/budget/);assert.equal(creates,n);oversize++;
assert(a.release()&&!a.release()&&b.release());const e=acquire(45);assert(!cache.has(a.key)&&cache.has(d.key));assert.deepEqual(bytes(e.canvas),bytes(drawThreeSlice({source:src,style:{...style,width:45},createCanvas}).canvas));checked+=45*7;
cache.clear();assert.equal(cache.stats().entries,2);assert(d.release()&&e.release());cache.clear();assert.equal(cache.stats().bytes,0);
for(let i=0;i<160;i++){const w=11+i%50,rowY=i%2*7,lease=acquire(w,rowY),reference=drawThreeSlice({source:src,style:{...style,width:w,rowY},createCanvas});assert.deepEqual(bytes(lease.canvas),bytes(reference.canvas));checked+=w*7;assert(cache.stats().bytes<=3000&&cache.stats().entries<=3);assert(lease.release());}
cache.clear();assert.equal(cache.stats().bytes,0);
const tiny=createBoundedSliceCache({maxBytes:3000,maxScratchBytes:1000});n=creates;assert.throws(()=>tiny.acquire({source:src,style,createCanvas:make}),/budget/);assert.equal(n,creates);oversize++;
const r={scope:'actual Node Skia Canvas 2D original R6 draw equivalence; synthetic authored UI fixture; cache accounting RGBA estimate only, not live Phaser GPU',rgbaPixelsExact:checked,actualNativeCanvasCreates:creates,pinnedRejectBeforeAllocation:pinned,oversizeRejectBeforeAllocation:oversize,cacheRefcountRelease:true,evictUnleasedOnly:true,clearPreservesLeases:true,maxAccountedBytes:3000,maxEntries:3};fs.writeFileSync('receipt.json',JSON.stringify(r,null,2));console.log(r);
