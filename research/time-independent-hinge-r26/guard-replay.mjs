import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {guardedArcHinge} from './guarded-arc-hinge.mjs';import {createArcHinge} from './arc-hinge.mjs';
const input=fs.readFileSync(0);let n=input.readUInt32LE(0),h=JSON.parse(input.subarray(4,4+n)),o=4+n;
const take=(Type,count)=>{let b=Uint8Array.from(input.subarray(o,o+Type.BYTES_PER_ELEMENT*count));o+=b.length;return new Type(b.buffer)};
const N=h.vertices,F=h.faces,rest=take(Float32Array,N*3),indices=take(Uint32Array,F*3),weld=take(Uint32Array,N),labels=take(Uint8Array,N);take(Uint16Array,N*4);take(Uint8Array,N*4);
const digest=createHash('sha256').update(Buffer.from(rest.buffer)).digest('hex'),source={rest,weld,labels,indices,centers:h.DIGITS[0].p,scale:h.scale,digit:0},hash={sourceSHA:h.sha,restSHA:digest};assert.equal(digest,h.restSha);
const rig=guardedArcHinge(source,hash),old=createArcHinge(source);
let exact=0;let firstW,firstM;
for(const phase of h.frames){const M=take(Float32Array,16),wrist=take(Float32Array,N*3);take(Float32Array,N*3);const a=rig.apply(wrist,M,phase),b=old.apply(wrist,M,phase);assert(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)));exact++;firstW??=wrist;firstM??=M}
const negative=[];for(const [name,fn] of [['wrongSource',()=>guardedArcHinge(source,{...hash,sourceSHA:'0'.repeat(64)})],['wrongRest',()=>guardedArcHinge(source,{...hash,restSHA:'0'.repeat(64)})],['wrongDigit',()=>guardedArcHinge({...source,digit:1},hash)],['nonfiniteMatrix',()=>{let m=firstM.slice();m[0]=NaN;return rig.apply(firstW,m,.5)}],['outOfRangePhase',()=>rig.apply(firstW,firstM,2)]]){assert.throws(fn);negative.push(name)}
assert(Buffer.from(rig.apply(firstW,firstM,0).buffer).equals(Buffer.from(firstW.buffer)));
console.log(JSON.stringify({exactSourceFrames:exact,sourceSHA:h.sha,restSHA:digest,sourceVertices:N,neutralPhaseExact:true,negativeRejected:negative}));
