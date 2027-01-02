import assert from 'node:assert/strict';import {primaryToneTexture}from './primary-tone.mjs';
let n=0;const w=64,h=64,src={width:w,height:h,data:new Uint8Array(w*h*4),colorFactors:new Float32Array(w*h)};
for(let i=0;i<w*h;i++){src.data.set([80+i%140,110+i%120,35+i%70,i%256],i*4);src.colorFactors[i]=.5+(i%200)/180;}
const saved=src.data.slice();
let out=[];
for(let v=0;v<4;v++){const a=primaryToneTexture(src,v),b=primaryToneTexture(src,v);assert.deepEqual(a.data,b.data);assert.equal(a.stats.alphaChanged,0);
 for(let i=0;i<w*h;i++){assert.equal(a.data[i*4+3],saved[i*4+3]);if(saved[i*4+3]===0)assert.deepEqual(a.data.subarray(i*4,i*4+4),saved.subarray(i*4,i*4+4));n++}
 assert(a.stats.rgbChanged>0);out.push(a.data)}
assert.deepEqual(src.data,saved);for(let i=0;i<out.length;i++)for(let j=0;j<i;j++)assert.notDeepEqual(out[i],out[j]);
assert.throws(()=>primaryToneTexture(src,4));assert.throws(()=>primaryToneTexture({...src,colorFactors:[]},0));assert.throws(()=>primaryToneTexture({...src,data:new Uint8ClampedArray(w*h*4)},0));
console.log(JSON.stringify({alphaAndTransparentPreservationChecks:n,variants:4,deterministic:true,inputUnchanged:true,rejected:3}));
const {updateExistingRGBA8}=await import('./primary-tone.mjs');
const gl={UNPACK_ALIGNMENT:1,UNPACK_FLIP_Y_WEBGL:2,UNPACK_PREMULTIPLY_ALPHA_WEBGL:3,UNPACK_COLORSPACE_CONVERSION_WEBGL:4,UNPACK_ROW_LENGTH:5,UNPACK_SKIP_ROWS:6,UNPACK_SKIP_PIXELS:7,UNPACK_IMAGE_HEIGHT:8,UNPACK_SKIP_IMAGES:9,ACTIVE_TEXTURE:10,TEXTURE_BINDING_2D:11,TEXTURE_2D:12,RGBA:13,UNSIGNED_BYTE:14};
const state=new Map(Array.from({length:11},(_,i)=>[i+1,i+17])),before=new Map(state),calls=[];
gl.getParameter=k=>state.get(k);gl.pixelStorei=(k,v)=>state.set(k,v);gl.activeTexture=v=>state.set(gl.ACTIVE_TEXTURE,v);gl.bindTexture=(k,v)=>state.set(gl.TEXTURE_BINDING_2D,v);
gl.texSubImage2D=(...args)=>calls.push(['sub',...args]);gl.generateMipmap=v=>calls.push(['mipmap',v]);
const originalUnpack=[4,false,false,0,0,0,0,0,0],tex={id:42};
const newTone=primaryToneTexture(src,0);
updateExistingRGBA8(gl,tex,newTone,originalUnpack,true);assert.deepEqual(state,before);assert.equal(calls[0][0],'sub');assert.equal(calls[0].at(-1),newTone.data);assert.equal(calls[1][0],'mipmap');
updateExistingRGBA8(gl,tex,src,originalUnpack,true);assert.deepEqual(state,before);assert.equal(calls[2].at(-1),src.data);
assert.throws(()=>updateExistingRGBA8(gl,tex,src,originalUnpack,false));assert.throws(()=>updateExistingRGBA8(gl,tex,src,[],true));
gl.texSubImage2D=()=>{throw Error('synthetic failure')};assert.throws(()=>updateExistingRGBA8(gl,tex,src,originalUnpack,true));assert.deepEqual(state,before);
console.log(JSON.stringify({syntheticUploadStateRestore:true,exactSourceRewrite:true,independenceGuard:true,failureStateRestore:true}));
