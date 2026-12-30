import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {restorePositionBits,restorePoseBits} from './precision-codec.mjs';import {crc,replay} from './source-replay.mjs';
const load=(n,C)=>{const b=fs.readFileSync(n);return new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))},sha=b=>crypto.createHash('sha256').update(b).digest('hex'),bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength),src='../wyvern-w28/';
const m=JSON.parse(fs.readFileSync('source-payload-w32-spec.json')),old=JSON.parse(fs.readFileSync(src+'source-payload-exact-spec.json')),legacy=load(src+'source-payload-exact.raw',Uint8Array),raw=load('source-payload-w32.raw',Uint8Array),sail=JSON.parse(fs.readFileSync('job-sailSpec--1.bin')),map=load(src+'original-sentinel-map.bin',Uint32Array);
assert.equal(m.name,'Crownback');assert.equal(m.frames,12);assert.equal(m.iterations,250);assert.equal(m.relax,undefined);assert.equal(sail.jointCount,88);
const off=m.sizes[0],at=m.sizes.slice(0,4).reduce((a,b)=>a+b,0),oldAt=old.sizes.slice(0,4).reduce((a,b)=>a+b,0),q=restorePositionBits(load(src+'gen/pos.bin',Float32Array),raw.subarray(off,off+m.sizes[1])),B=restorePoseBits(raw.subarray(at,at+m.sizes[4]),m.frames,sail.jointCount),P=load(src+'poses-f64.bin',Float64Array),C=new Float32Array(P);
assert(bytes(q).equals(fs.readFileSync(src+'w6/accessor-36.bin'))&&crc(q)===m.sourcePositionCRC);
assert(bytes(B).equals(bytes(legacy.subarray(oldAt,oldAt+old.sizes[4])))&&bytes(B).equals(bytes(C))&&crc(B)===m.sourcePoseCRC);
const coeff=raw.subarray(at+m.sizes[4],at+m.sizes[4]+m.sizes[5]);assert(bytes(coeff).equals(fs.readFileSync(src+'coef-f32.bin')));
const negatives=[];
for(const [name,modify,expected] of [
 ['positionResidualCRC',(b,d)=>b[off+15]^=1,'source position residual CRC'],
 ['poseMatrixCRC',(b,d)=>b[at+20]^=1,'source pose CRC'],
 ['boundaryWrong',(b,d)=>d.relax=false,'source PBD identity'],
 ['phaseWrong',(b,d)=>d.frames=16,'source PBD identity'],
 ['triangleCRC',(b,d)=>d.sourceTriangleCRC^=1,'source geometry CRC'],
]){
  const r=raw.slice(),d=JSON.parse(JSON.stringify(m));modify(r,d);let observed;try{replay(r,d,sail,map,true);throw Error('accepted invalid')}catch(e){observed=e.message}
  assert.equal(observed,expected);negatives.push({name,observed});
}
const result={name:m.name,sourceVertices:q.length/3,sourcePositionBytes:q.byteLength,sourcePositionSHA:sha(bytes(q)),sourcePositionCRC:crc(q),phaseCount:m.frames,iterations:m.iterations,boundary:'relaxed (original W28 algorithm)',jointCount:sail.jointCount,phaseMatrixBytes:B.byteLength,phaseMatrixSHA:sha(bytes(B)),phaseMatrixCRC:crc(B),exactAuthoredMatrixF64ToF32:true,exactOldW28Matrix:true,exactActualSourcePositions:true,exactSourceCoefficients:true,coefficientSHA:sha(bytes(coeff)),negatives};
fs.writeFileSync('actual-precision-receipt.json',JSON.stringify(result,null,2));console.log(result);
