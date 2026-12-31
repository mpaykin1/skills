import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import crypto from 'node:crypto';import zlib from 'node:zlib';
const D=process.env.W34_SOURCE_DIR||'../wyvern-w33/needlewing-private',K='restored-jobs',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=(p,n,i=-1)=>new Uint8Array(fs.readFileSync(p+'/job-'+n+'-'+i+'.bin')),map=(n)=>new Uint8Array(fs.readFileSync(D+'/'+n+'.bin.raw')),def=b=>new Uint8Array(zlib.deflateSync(b));
function worker(path,name){
 let result=null;const self={postMessage(x){if(!x.progress)result=x}};
 const c=vm.createContext({self,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Int32Array,Float32Array,Float64Array,DataView,ArrayBuffer,Math,BigInt,Number,Error,Set,Map,TextDecoder,TextEncoder,Blob,Response,DecompressionStream,performance,Promise});
 vm.runInContext(fs.readFileSync(path+'/job-'+name+'WorkerGz--1.bin','utf8'),c);
 return async data=>{result=null;await self.onmessage({data});if(!result||result.error)throw Error(name+': '+JSON.stringify(result));return result}
}
function fields(a,b,prefix=''){
 let rows=[];
 for(const k of Object.keys(a)){
  const x=a[k],y=b[k],name=prefix+k;
  if(ArrayBuffer.isView(x)){assert(ArrayBuffer.isView(y)&&x.constructor===y.constructor&&x.length===y.length,name);let p=Buffer.from(x.buffer,x.byteOffset,x.byteLength),q=Buffer.from(y.buffer,y.byteOffset,y.byteLength);assert(p.equals(q),name);rows.push({name,bytes:p.length,sha:sha(p),exact:true});}
  else if(x&&typeof x==='object'&&!Array.isArray(x)){rows.push(...fields(x,y,name+'.'));}
  else if(Array.isArray(x)){for(let j=0;j<x.length;j++)if(ArrayBuffer.isView(x[j]))rows.push(...fields({[j]:x[j]},{[j]:y[j]},name+'.'));}
 }
 return rows;
}
const inputs={
 horn:p=>({spec:def(read(p,'hornSpec')),map:def(read(p,'hornMap'))}),
 scute:p=>({spec:map('seg-2-scuteSpec'),extra:def(read(p,'scuteExtras')),map:map('seg-5-scuteMap')}),
 eye:p=>({specs:[def(read(p,'eyeSpecs',0)),def(read(p,'eyeSpecs',1))],maps:[map('seg-3-eyeMaps-0'),map('seg-4-eyeMaps-1')]}),
 hide:p=>({spec:def(read(p,'hideSpec')),map:map('seg-6-hideMap')}),
 sail:p=>({spec:def(read(p,'sailSpec')),map:map('seg-7-sailMap')})
};
let rows=[],sail={};for(const name of Object.keys(inputs)){
 const t=performance.now(),a=await worker(D,name)(inputs[name](D)),b=await worker(K,name)(inputs[name](K)),f=fields(a.a,b.a);assert(f.length>0);rows.push({name,fields:f,comparedBytes:f.reduce((n,x)=>n+x.bytes,0),elapsedMS:performance.now()-t,exact:true});if(name==='sail')sail={a:a.a.sourceMap,b:b.a.sourceMap};fs.writeFileSync('geometry-worker-receipt-partial.json',JSON.stringify(rows,null,2));console.log(name,f.length,rows.at(-1).comparedBytes);
}
let t=performance.now(),a=await worker(D,'morph')({spec:def(read(D,'morphSpec')),map:map('seg-8-morphMap'),mapping:sail.a.buffer,sail:def(read(D,'sailSpec'))}),b=await worker(K,'morph')({spec:def(read(K,'morphSpec')),map:map('seg-8-morphMap'),mapping:sail.b.buffer,sail:def(read(K,'sailSpec'))}),f=fields({arrays:a.arrays},{arrays:b.arrays});assert(f.length===12);rows.push({name:'morph',fields:f,comparedBytes:f.reduce((n,x)=>n+x.bytes,0),elapsedMS:performance.now()-t,exact:true});console.log('morph',f.length,rows.at(-1).comparedBytes)
const receipt={actualOriginalWorkersVsW34RestoredWorkers:rows,allExact:true,totalComparedBytes:rows.reduce((n,x)=>n+x.comparedBytes,0),actualMorphFields:f.length};
fs.writeFileSync('geometry-worker-exact-receipt.json',JSON.stringify(receipt,null,2));console.log('total',receipt.totalComparedBytes);
