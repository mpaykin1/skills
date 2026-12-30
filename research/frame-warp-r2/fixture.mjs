import assert from 'node:assert/strict';import {cpuReduceMask,packCount,unpackCount} from './gpu-mask.mjs';
let counts=0,negative=0;
for(let w=1;w<=37;w++)for(let h=1;h<=33;h++)for(let pattern=0;pattern<5;pattern++){
 const a=new Uint8Array(w*h).fill(255);
 if(pattern===1)a[0]=0;if(pattern===2)a[a.length-1]=254;if(pattern===3)for(let i=0;i<a.length;i++)if(i%13===0)a[i]=0;if(pattern===4)a.fill(0);
 let n=0;for(const x of a)if(x!==255)n++;
 const r=cpuReduceMask(a,w,h);assert.equal(r.count,n);assert.equal(unpackCount(packCount(n)),n);counts++;
}
for(let n of [0,1,255,256,65535,65536,0xffffff])assert.equal(unpackCount(packCount(n)),n);
for(const bad of [-1,.5,NaN,0x1000000]){assert.throws(()=>packCount(bad));negative++;}
for(const args of [[[],0,1],[[0],2,2],[[0],1.5,1]]){assert.throws(()=>cpuReduceMask(...args));negative++;}
console.log(JSON.stringify({exactOddEvenAndCornerPatterns:counts,packedLimits:7,rejectedInvalid:negative,maxCount:0xffffff}));
