const assert=require('node:assert/strict');
const {Worker}=require('node:worker_threads');
const {createHash}=require('node:crypto');
require('./memory-worker.js');
const fixture=`self.onmessage=({data:job})=>{const n=job.size*job.size,C=new Uint8Array(4*n),R=new Uint8Array(4*n),M=new Uint8Array(4*n),H=new Float32Array(n),A=new Uint8Array(4*n);let x=job.seed>>>0;for(let i=0;i<C.length;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;C[i]=x&255;R[i]=(x>>>8)&255;M[i]=(x>>>16)&255;A[i]=(x>>>24)&255;if(i<n)H[i]=(x%65536)/65536;}const arrays=job.kind==='std08'?{C,R,M,A}:{C,R,M,H};self.postMessage({job,arrays},Object.values(arrays).map(a=>a.buffer));};`;
const sha=v=>createHash('sha256').update(v).digest('hex');
const expected=sha(fixture);
function createChecked(source,pin){if(sha(source)!==pin)throw Error('unapproved worker bytes');return META_MEMORY_MATERIAL_WORKER_R1.makeMemoryWorker(source,{expectedLength:source.length}).worker}
function native(){return new Worker("const {parentPort}=require('node:worker_threads');const self={postMessage:(v,t)=>parentPort.postMessage(v,t)};"+fixture+";parentPort.on('message',data=>self.onmessage({data}));",{eval:true})}
async function run(){
 const a=createChecked(fixture,expected),b=native();let bytes=0,checks=0;
 for(const kind of ['legacy','std08'])for(const size of [2,8,128,768]){
  const job={role:'synthetic',size,seed:27,kind};const pa=new Promise((resolve,reject)=>{a.onmessage=e=>resolve(e.data);a.onerror=reject});const pb=new Promise((resolve,reject)=>{b.once('message',resolve);b.once('error',reject)});a.postMessage(job);b.postMessage(job);const [x,y]=await Promise.all([pa,pb]);assert.deepEqual(x.job,y.job);
  for(const k of Object.keys(x.arrays)){const q=Buffer.from(x.arrays[k].buffer),r=Buffer.from(y.arrays[k].buffer);assert(q.equals(r));bytes+=q.length;checks++}
 }
 for(const invalid of [{role:'x',size:1,seed:0},{role:'x',size:769,seed:0},{role:'x',size:3,seed:.1},{role:1,size:3,seed:0}])assert.throws(()=>a.postMessage(invalid));
 assert.throws(()=>createChecked(fixture+' ',expected));assert.throws(()=>META_MEMORY_MATERIAL_WORKER_R1.makeMemoryWorker('self.onmessage=()=>fetch(1);self.postMessage', {expectedLength:45}));
 const terminated=createChecked(fixture,expected);let called=false;terminated.onmessage=()=>called=true;terminated.postMessage({role:'x',size:2,seed:0,kind:'legacy'});assert.throws(()=>terminated.postMessage({role:'x',size:2,seed:0,kind:'legacy'}));terminated.terminate();await new Promise(r=>setTimeout(r,10));assert(!called);assert.throws(()=>terminated.postMessage({role:'x',size:2,seed:0,kind:'legacy'}));
 a.terminate();await b.terminate();console.log(JSON.stringify({jobs:8,arrays:checks,exactBytes:bytes,rejects:8,earlyTerminate:true}));
}
run().catch(e=>{console.error(e);process.exit(1)});
