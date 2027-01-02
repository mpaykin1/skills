import assert from 'node:assert/strict';
import {compactCardIndices,taperCardFraction} from './compact-card-indices.mjs';
let checks=0;
for(let n=1;n<=500;n++) {
 const raw=Uint32Array.from({length:6*n},(_,j)=>Math.floor(j/6)*4+[0,1,2,1,3,2][j%6]);
 const c=compactCardIndices(raw,4*n);
 assert(c instanceof Uint16Array);assert.equal(c.byteLength,raw.byteLength/2);assert.deepEqual(Array.from(c),Array.from(raw));checks++;
 const p=n*.37,a=n*.23;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const u=i/10,h=j/10,v=taperCardFraction(u,h,p,a);assert(v>=Math.min(.5,u)-1e-15&&v<=Math.max(.5,u)+1e-15);if(!h)assert.equal(v,u);checks++}
}
assert(compactCardIndices([65535],65536) instanceof Uint16Array);
assert(compactCardIndices([65536],65537) instanceof Uint32Array);
for(const x of [[[-1],3],[[3],3],[[1.1],3],[[NaN],3],[[0],0],[[0],-1]])assert.throws(()=>compactCardIndices(...x));
for(const x of [[-1,.4,1,1],[.4,1.1,1,1],[.4,.1,NaN,1]])assert.throws(()=>taperCardFraction(...x));
console.log(JSON.stringify({checks,boundary:2,rejects:9}));
