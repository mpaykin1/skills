import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const D=process.env.W34_SOURCE_DIR||'../wyvern-w33/needlewing-private',K='restored-jobs',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function context(p){const c=vm.createContext({self:{},Uint8Array,Float32Array,DataView,ArrayBuffer,Math,BigInt,Number,Error});vm.runInContext(fs.readFileSync(p+'/job-workerGz--1.bin','utf8')+'\n;globalThis.render=generateMaterial;',c);return c;}
const a=context(D),b=context(K),recipe=JSON.parse(fs.readFileSync(D+'/meta.json')).packed.recipes,orig=new Uint8Array(fs.readFileSync(D+'/vessels-original-records.bin'));
const t=performance.now(),x=a.render(3,recipe,orig),first=performance.now()-t,y=b.render(3,recipe,orig),second=performance.now()-t-first,fields=[];
for(const n of ['albedo','normal','rough']){assert(Buffer.from(x[n]).equals(Buffer.from(y[n])));fields.push({channel:n,bytes:x[n].length,sha:sha(x[n]),exact:true})}
let r={sameWorkerSource:sha(fs.readFileSync(D+'/job-workerGz--1.bin'))===sha(fs.readFileSync(K+'/job-workerGz--1.bin')),fields,comparedBytes:fields.reduce((a,b)=>a+b.bytes,0),allExact:true,firstMS:first,secondMS:second};fs.writeFileSync('material-exact-receipt.json',JSON.stringify(r,null,2));console.log(r)
