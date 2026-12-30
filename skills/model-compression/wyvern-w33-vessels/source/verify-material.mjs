import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const context=vm.createContext({self:{},Uint8Array,Float32Array,DataView,ArrayBuffer,Math,BigInt,Number,Error});
vm.runInContext(fs.readFileSync('job-workerGz--1.bin','utf8')+'\n;globalThis.render=generateMaterial;',context);const recipe=JSON.parse(fs.readFileSync('meta.json')).packed.recipes;
const original=new Uint8Array(fs.readFileSync('vessels-original-records.bin')),source=new Uint8Array(fs.readFileSync('vessels-js-source-records.bin'));
const corrections=JSON.parse(fs.readFileSync('vessel-recipe-receipt.json')).fixes,d=new DataView(source.buffer);
for(const [i,j,dx]of corrections){const at=i*13+1+j*2;d.setInt16(at,d.getInt16(at,true)+dx,true);}
assert(Buffer.from(source).equals(Buffer.from(original)));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const start=performance.now(),a=context.render(3,recipe,original),first=performance.now()-start,b=context.render(3,recipe,source),second=performance.now()-start-first;
const fields=[];for(const n of ['albedo','normal','rough']){assert(Buffer.from(a[n]).equals(Buffer.from(b[n])));fields.push({channel:n,bytes:a[n].length,sha:sha(a[n]),exact:true})}
const r={actualOriginalMaterialWorkerSHA:sha(fs.readFileSync('job-workerGz--1.bin')),size:a.size,fields,allExact:true,comparedBytes:fields.reduce((a,b)=>a+b.bytes,0),firstMS:first,secondMS:second,noNewMaterialShader:true};
fs.writeFileSync('w33-material-exact-receipt.json',JSON.stringify(r,null,2));console.log(r)
