// Lossless meshopt bufferView compression, no attribute/animation quantization.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {MeshoptEncoder as E} from '../neon-city-r14-fracture/meshopt_encoder.mjs';
import {MeshoptDecoder as D} from '../neon-city-r14-fracture/meshopt_decoder.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),src=fs.readFileSync('glb-r4/ClayVolume3-Source.glb');
assert.equal(sha(src),'a3d2fc067af45f96eabcfd37e307cced6150b19b63e32541da940a62211a7b11');
const n=src.readUInt32LE(12),j=JSON.parse(src.subarray(20,20+n)),raw=src.subarray(28+n);
assert.equal(j.buffers.length,1);const orig=structuredClone(j);await E.ready;await D.ready;
const chunks=[],seen=new Map();let reused=0,reusedBytes=0,offset=0,attr=0,index=0,sourceBytes=0,encodedBytes=0;const rows=[];
for(let i=0;i<j.bufferViews.length;i++){
 const v=j.bufferViews[i],a=j.accessors.filter(a=>a.bufferView===i);assert.equal(a.length,1);const ac=a[0];
 const type=ac.type==='SCALAR'?1:ac.type==='VEC3'?3:ac.type==='VEC4'?4:0;assert(type);
 const stride=(ac.componentType===5126?4:ac.componentType===5123?2:0)*type;
 assert.equal(v.byteLength,ac.count*stride);
 const buf=raw.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),mode=ac.componentType===5123?'INDICES':'ATTRIBUTES';
 const enc=Buffer.from(E.encodeGltfBuffer(buf,ac.count,stride,mode)),dec=new Uint8Array(buf.length);
 D.decodeGltfBuffer(dec,ac.count,stride,enc,mode,'NONE');assert.equal(sha(dec),sha(buf),'view '+i);
 const key=[sha(buf),mode,ac.count,stride].join(':');let at=offset;
 if(seen.has(key)){const prior=seen.get(key);assert.equal(sha(prior.enc),sha(enc));at=prior.offset;reused++;reusedBytes+=enc.length;}
 else{seen.set(key,{enc,offset});chunks.push(enc);offset+=enc.length;const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}}
 v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:at,byteLength:enc.length,byteStride:stride,count:ac.count,mode,filter:'NONE'}};
 v.buffer=1; // virtual uncompressed bytes in required extension fallback buffer
 rows.push({view:i,mode,count:ac.count,stride,rawBytes:buf.length,encodedBytes:enc.length,rawSHA:sha(buf)});
 (mode==='INDICES'?index++:attr++);sourceBytes+=buf.length;encodedBytes+=enc.length;
}
j.buffers=[{byteLength:offset},{byteLength:orig.buffers[0].byteLength,extensions:{EXT_meshopt_compression:{fallback:true}}}];j.extensionsUsed=[...(j.extensionsUsed||[]),'EXT_meshopt_compression'];j.extensionsRequired=[...(j.extensionsRequired||[]),'EXT_meshopt_compression'];
// Source semantics all exact after excluding only transport extension structures.
for(const k of Object.keys(orig).filter(k=>!['buffers','bufferViews','extensionsUsed','extensionsRequired'].includes(k)))assert.deepEqual(j[k],orig[k],k);
for(let i=0;i<j.bufferViews.length;i++){const v=structuredClone(j.bufferViews[i]);delete v.extensions;v.buffer=0;assert.deepEqual(v,orig.bufferViews[i])}
let js=Buffer.from(JSON.stringify(j));const pad=(4-js.length%4)%4;if(pad)js=Buffer.concat([js,Buffer.alloc(pad,32)]);
const bin=Buffer.concat(chunks),head=Buffer.alloc(12),jhead=Buffer.alloc(8),bhead=Buffer.alloc(8);
head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+js.length+bin.length,8);jhead.writeUInt32LE(js.length,0);jhead.writeUInt32LE(0x4e4f534a,4);bhead.writeUInt32LE(bin.length,0);bhead.writeUInt32LE(0x004e4942,4);
const out=Buffer.concat([head,jhead,js,bhead,bin]);assert(out.length<src.length);
fs.writeFileSync('glb-r4/ClayVolume3-Meshopt-Dedup.glb',out);fs.writeFileSync('glb-r4/meshopt-dedup-receipt.json',JSON.stringify({sourceSHA:sha(src),sourceBytes:src.length,newSHA:sha(out),bytes:out.length,decodedSourceBytes:sourceBytes,encodedBytes,reused,reusedBytes,attributeViews:attr,indexViews:index,views:rows,allExact:true,sourceSemanticsExact:true,shaderParity:'HOLD unchanged'},null,2)+'\n');
console.log(JSON.stringify({sourceBytes:src.length,newBytes:out.length,newSHA:sha(out),views:rows.length,attr,index,raw:sourceBytes,packed:encodedBytes,reused,reusedBytes,exact:true}))
