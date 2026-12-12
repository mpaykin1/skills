import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const [moduleDir,requestPath,outRoot]=process.argv.slice(2);
const req=JSON.parse(fs.readFileSync(requestPath,'utf8'));
const {selectArchitecture,buildArchitecture,grammarGLB}=await import(pathToFileURL(path.resolve(moduleDir,'grammars.mjs')).href);
const {exportArchitecture}=await import(pathToFileURL(path.resolve(moduleDir,'architecture.mjs')).href);
const COUNTS={'carved-sanctuary':13092,'viaduct':34452,'sun-temple':80904,'terraced-palace':73376,'cliff-city':167976,'guardian-statue':122168};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
if(!Array.isArray(req)||req.length<1||req.length>8)throw Error('architecture request budget');
const seen=new Set();
for(const o of req){if(typeof o.id!=='string'||! /^[a-zA-Z0-9_-]{1,64}$/.test(o.id)||seen.has(o.id.toLowerCase()))throw Error('invalid object ID');seen.add(o.id.toLowerCase());if(!Object.hasOwn(COUNTS,o.recipe)||selectArchitecture(o)!==o.recipe)throw Error('unsupported or protected architecture');}
const files=[], cache=new Map();
for(const o of req){let a=cache.get(o.recipe);if(!a){a=await buildArchitecture(o);cache.set(o.recipe,a)}const m=a.mesh;
if(a.source.edgeIssues!==0||m.positions.length!==m.normals.length||m.positions.length%3||m.indices.length%3||m.positions.length/3<4||m.indices.length/3!==COUNTS[o.recipe]||(o.recipe==='carved-sanctuary'&&a.source.indices.length/3!==34456)||a.collider.positions!==m.positions||a.collider.indices!==m.indices)throw Error('approved geometry contract failed');
for(const v of m.positions)if(!Number.isFinite(v))throw Error('nonfinite position');for(const v of m.normals)if(!Number.isFinite(v))throw Error('nonfinite normal');for(const i of m.indices)if(i>=m.positions.length/3)throw Error('bad index');
const p=Buffer.from(m.positions.buffer,m.positions.byteOffset,m.positions.byteLength),n=Buffer.from(m.normals.buffer,m.normals.byteOffset,m.normals.byteLength),ix=Buffer.from(m.indices.buffer,m.indices.byteOffset,m.indices.byteLength),bin=Buffer.concat([p,n,ix]),glb=Buffer.from(o.recipe==='carved-sanctuary'?exportArchitecture(a.source):grammarGLB(o.recipe,a.source));
const name=o.id+'-'+o.recipe,b=name+'.mesh.bin',g=name+'.glb',j=name+'.mesh.json';
const record={schema:'meta-indexed-mesh-v1',objectId:o.id,recipe:o.recipe,materialRole:'stone',geometry:{file:b,sha256:sha(bin),vertexCount:m.positions.length/3,triangleCount:m.indices.length/3,positions:{offset:0,bytes:p.length,type:'float32-le'},normals:{offset:p.length,bytes:n.length,type:'float32-le'},indices:{offset:p.length+n.length,bytes:ix.length,type:'uint32-le'}},collider:{geometry:'same-indexed-mesh',positions:'positions',indices:'indices'},original:{file:g,sha256:sha(glb),triangles:a.source.indices.length/3},renderIntegration:'pending',physicsIntegration:'pending'};
fs.writeFileSync(path.join(outRoot,b),bin,{flag:'wx'});fs.writeFileSync(path.join(outRoot,g),glb,{flag:'wx'});fs.writeFileSync(path.join(outRoot,j),JSON.stringify(record,null,2)+'\n',{flag:'wx'});files.push(b,g,j);}
console.log(JSON.stringify({files,objects:req.length,recipes:[...cache.keys()]}));
