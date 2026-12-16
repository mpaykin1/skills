import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createCuller} from './culling.mjs';
const js=createCuller(), kernels=[];
for(const file of process.argv.slice(2)){
 const c=createCuller();
 assert.equal(await c.enableWasm(readFileSync(file)),true,file+' load');
 kernels.push([file,c]);
}
assert.ok(kernels.length,'provide compiled WASM files');
let seed=1234567;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const planes=new Float32Array([1,0,0,100,-1,0,0,100,0,1,0,100,0,-1,0,100,0,0,1,100,0,0,-1,100]);
const bands=new Float32Array([1,100,400,1600,6400]);
let compared=0;
for(const n of [0,1,7,16384,16385,32771]){
 const s=new Float32Array(n*4),a=new Uint8Array(n),b=new Uint8Array(n);
 for(let i=0;i<n;i++){s[i*4]=rand()*400-200;s[i*4+1]=rand()*400-200;s[i*4+2]=rand()*400-200;s[i*4+3]=rand()*10;}
 const edge=[0,0,0,0,1,0,0,0,10,0,0,0,101,0,0,1,101.001,0,0,1,NaN,0,0,1,0,0,0,-1];
 s.set(edge.slice(0,s.length)); 
 for(const camera of [[0,0,0],[5,-2,10]]) {
  const v=js.classify(s,n,planes,bands,camera,a);
  for(const [file,c] of kernels){assert.equal(c.classify(s,n,planes,bands,camera,b),v,file);assert.deepEqual(b,a,file);assert.notEqual(c.backend,'javascript','fallback is not parity');compared+=n;}
 }
 if(n===32771){
   for(const [label,c] of [['JS',js],...kernels]){
    for(let k=0;k<40;k++)c.classify(s,n,planes,bands,[0,0,0],b);
    const times=[];for(let k=0;k<100;k++){const t=performance.now();c.classify(s,n,planes,bands,[0,0,0],b);times.push(performance.now()-t);}
    times.sort((a,b)=>a-b);console.log(label,'median ms',times[50].toFixed(3),'p95 ms',times[95].toFixed(3));
   }
 }
}
console.log('PASS classifications:',compared);
