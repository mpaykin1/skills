import assert from 'node:assert/strict';
import {factorSharedScalar,expandSharedScalar} from './shared-instance-scalar.mjs';
let checks=0,seed=11;function ok(b){assert(b);checks++}function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed}
for(let i=0;i<10000;i++){
 const n=1+rnd()%24,stride=2+rnd()%5,lane=rnd()%stride,a=new Float32Array(n*stride),u=new Uint32Array(a.buffer),shared=i%2?.61:.1;
 for(let j=0;j<u.length;j++)u[j]=rnd();
 for(let j=0;j<n;j++)a[j*stride+lane]=shared;
 const fact=factorSharedScalar(a,n,stride,lane);ok(fact!==null&&fact.savedFloats===n);
 const out=expandSharedScalar(fact);ok(Buffer.from(out.buffer).equals(Buffer.from(a.buffer)));
 if(n>1){a[lane]=shared+.1;ok(factorSharedScalar(a,n,stride,lane)===null);}
}
for(const a of [new Float32Array([1,0,2,-0]),new Float32Array([1,NaN,2,NaN]),new Float32Array([1,Infinity,2,Infinity])])ok(factorSharedScalar(a,2,2,1)===null);
ok(factorSharedScalar(new Float32Array(4),0,2,1)===null);
ok(factorSharedScalar(new Float32Array(4),3,2,1)===null);
console.log(JSON.stringify({checks,scope:'generic audit helper exact Float32 reconstruction; actual source runtime producer avoids scans'}))
