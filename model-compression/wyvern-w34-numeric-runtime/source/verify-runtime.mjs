import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import zlib from 'node:zlib';import {restoreW34Runtime}from './restore-runtime.mjs';
const D=process.env.W34_SOURCE_DIR||'../wyvern-w33/needlewing-private',jobs=JSON.parse(fs.readFileSync(D+'/jobs.json')),orig=fs.readFileSync(D+'/seg-9-runtime.bin.raw'),main=fs.readFileSync(D+'/runtime.js'),container=fs.readFileSync('runtime-w34.raw'),crc=b=>zlib.crc32(b)>>>0,sha=b=>crypto.createHash('sha256').update(b).digest('hex'),runtimeCheck=[main.length,crc(main)],proof={};
const out=restoreW34Runtime(container,jobs,runtimeCheck,crc,proof);assert(Buffer.from(out).equals(orig));let off=0,rows=[];
fs.mkdirSync('restored-jobs',{recursive:true});
for(let [n,i,k,len,c]of jobs){let b=Buffer.from(out.subarray(off,off+=len)),a=fs.readFileSync(D+'/job-'+n+'-'+i+'.bin');assert(b.equals(a)&&crc(b)===c);rows.push({name:n,index:i,bytes:b.length,sha:sha(b),exact:true});fs.writeFileSync('restored-jobs/job-'+n+'-'+i+'.bin',b);}
assert(Buffer.from(out.subarray(off)).equals(main));fs.writeFileSync('restored-jobs/runtime.js',out.subarray(off));
const negative=[];
function neg(name,fn){let a=Buffer.from(container);fn(a);let msg=null;try{restoreW34Runtime(a,jobs,runtimeCheck,crc,{})}catch(e){msg=e.message}assert(msg,name);negative.push({name,error:msg});}
neg('magic',a=>a[0]^=1);neg('count',a=>a.writeUInt32LE(99,4));neg('total',a=>a.writeUInt32LE(1,8));neg('originalCRC',a=>a[12]^=1);neg('segment length',a=>a.writeUInt32LE(0x80000001,16));neg('numeric lengths',a=>a.writeUInt32LE(1,16+17*4+4));neg('invalid predictor',a=>a[16+17*4+20]=255);neg('literal marker overflow',a=>a[16+17*4+23]=1);neg('numeric CRC corruption',a=>a[a.length-1]^=1);
assert.throws(()=>restoreW34Runtime(container.subarray(0,-1),jobs,runtimeCheck,crc,{}));negative.push({name:'truncated',error:'rejected'});
assert.throws(()=>restoreW34Runtime(Buffer.concat([container,Buffer.from([0])]),jobs,runtimeCheck,crc,{}));negative.push({name:'trailing',error:'rejected'});
let r={proof,sourceRawSHA:sha(orig),restoredRawSHA:sha(out),sameAll16Jobs:rows.length===16,sameRendererSHA:sha(main),rows,negative};fs.writeFileSync('runtime-replay-receipt.json',JSON.stringify(r,null,2));console.log(JSON.stringify({proof,negative,sourceRawSHA:r.sourceRawSHA,sameAll16Jobs:r.sameAll16Jobs,sameRendererSHA:r.sameRendererSHA}));
