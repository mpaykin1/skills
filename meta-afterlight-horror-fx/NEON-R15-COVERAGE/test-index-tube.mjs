import assert from 'node:assert/strict';import {indexedTube,referenceTube} from './index-tube.mjs';
for(let i=0;i<1000;i++){const a=[Math.sin(i)*13,Math.cos(i*.1)*26,i*.08],b=[a[0]+Math.cos(i*.7)*.1,a[1]+.21,a[2]+Math.sin(i*.8)*.1],r=.01+(i%7)*.004;const x=indexedTube(a,b,r),ref=referenceTube(a,b,r),out=new Float32Array(x.index.length*3);for(let k=0;k<x.index.length;k++)out.set(x.position.subarray(x.index[k]*3,x.index[k]*3+3),k*3);assert.deepEqual(out,ref);assert.equal(x.index.length,36);assert.equal(x.position.length,42);}
console.log("1000 exact triangle-stream fixtures");
