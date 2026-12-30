import fs from 'node:fs';import {createHash} from 'node:crypto';import {parseGLB,seat} from './substrate.mjs';
let raw=fs.readFileSync(process.argv[2]??'authorized-owner-model.json');const sha=a=>createHash('sha256').update(a).digest('hex');
if(sha(raw)!=='b8f501510c28c368628814c03976b88864389c8c81cb9539e8f4cfe3fecf5a6f')throw Error('wrong owner source');
let doc=JSON.parse(raw),b=Buffer.from(doc.glb,'base64');if(sha(b)!=='21ff5247155de0b47c421246e8347912fa0c32d06757d6512595acf3dbd6a08e')throw Error('GLB source mismatch');
let s=parseGLB(b);let slots=[];for(let r of [.14,.12,.105,.09,.075,.065,.055,.05,.045,.04,.035,.03]){try{slots.push(seat(s,r))}catch(e){console.log('unavailable',r,e.message)}}
console.log('source meshes',s.meshes.length,s.triangles,s.lo,s.hi,'seats',slots);
fs.writeFileSync('source-seat-private.json',JSON.stringify({sourceSHA:sha(raw),GLBSHA:sha(b),GLBBytes:b.length,triangles:s.triangles,meshes:s.meshes.length,lo:s.lo,hi:s.hi,seats:slots},null,2));fs.writeFileSync('whale-source-private.glb',b);
