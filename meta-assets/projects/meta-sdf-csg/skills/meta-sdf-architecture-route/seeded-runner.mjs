import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const [moduleDir,requestPath,out,engine='native']=process.argv.slice(2);
if(!['native','oss'].includes(engine))throw Error('unknown seed engine');
const load=n=>import(pathToFileURL(path.join(moduleDir,n)).href);
const {createVariant,shapeDistance,graphDistance,families}=await load(engine==='oss'?'infinite-oss.mjs':'infinite.mjs');
const {makeGLB,edgeIssues}=await load('geometry.mjs');
const req=JSON.parse(fs.readFileSync(requestPath,'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
if(!Array.isArray(req)||!req.length||req.length>8)throw Error('request budget');
const cache=new Map(),hist=new Map(),ids=new Set(),files=[];
for(const o of req){
 if(!/^[a-zA-Z0-9_-]{1,64}$/.test(o.id)||ids.has(o.id.toLowerCase())||!families.includes(o.recipe)||!Number.isInteger(o.seed)||o.seed<0||o.seed>0xffffffff||['protected','existingApproved','character','physicsDriven'].some(k=>o[k]))throw Error('invalid seeded descriptor');ids.add(o.id.toLowerCase());
 const key=o.recipe+':'+o.seed;let a=cache.get(key);if(!a){let history=hist.get(o.recipe)||[];a=createVariant(o.recipe,o.seed,history,72);if(history.some(h=>graphDistance(a.plan,h.plan)<.34||shapeDistance(a.fingerprint,h.fingerprint)<.13))throw Error('diversity regression');cache.set(key,a);hist.set(o.recipe,[...history,a].slice(-3));}
 const p=Float32Array.from(a.qp,v=>v/4096),n=Float32Array.from(a.qn,v=>v/127),i=Uint32Array.from(a.i),mesh={positions:p,indices:i};if(edgeIssues(mesh)||!i.length||n.length!==p.length||i.some(x=>x>=p.length/3)||p.some(x=>!Number.isFinite(x)))throw Error('invalid indexed geometry');
 const bin=Buffer.concat([buf(p),buf(n),buf(i)]),glb=Buffer.from(makeGLB(mesh,0)),stem=o.id+'-'+o.recipe,b=stem+'.mesh.bin',g=stem+'.glb',j=stem+'.mesh.json';
 const record={schema:'meta-indexed-mesh-v1',objectId:o.id,recipe:o.recipe,materialRole:'stone',generation:{engine,requestedSeed:o.seed,actualSeed:a.plan.seed,signature:a.signature,fingerprint:Buffer.from(a.fingerprint).toString('base64'),plan:a.plan},geometry:{file:b,sha256:sha(bin),vertexCount:p.length/3,triangleCount:i.length/3,positions:{offset:0,bytes:p.byteLength,type:'float32-le'},normals:{offset:p.byteLength,bytes:n.byteLength,type:'float32-le'},indices:{offset:p.byteLength+n.byteLength,bytes:i.byteLength,type:'uint32-le'}},collider:{geometry:'same-indexed-mesh',positions:'positions',indices:'indices'},original:{file:g,sha256:sha(glb),triangles:i.length/3},renderIntegration:'pending',physicsIntegration:'pending'};
 for(const [name,data] of [[b,bin],[g,glb],[j,JSON.stringify(record,null,2)+'\n']])fs.writeFileSync(path.join(out,name),data,{flag:'wx'});files.push(b,g,j);
}
console.log(JSON.stringify({objects:req.length,uniqueVariants:cache.size,files}));
