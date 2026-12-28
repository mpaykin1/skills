import {roles,wrapped,detail,bakeDetail} from './material-detail-v2.mjs';
import * as T from '../monster-atlas-owner-source/qa/three/build/three.module.js';
import fs from 'node:fs';import crypto from 'node:crypto';
const sha=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
let all=[];
for(const role of roles){let a=bakeDetail(T,role,731,48,1.42),b=bakeDetail(T,role,731,48,1.42),c=bakeDetail(T,role,732,48,1.42);let delta=0,seams=0;for(const k of ['C','R','M','H']){if(sha(a.arrays[k])!==sha(b.arrays[k]))throw Error('nondeterministic '+role);if(sha(a.arrays[k])!==sha(c.arrays[k]))delta++;let ar=a.arrays[k],stride=k==='H'?1:4;for(let j=0;j<48;j++)for(let p=0;p<stride;p++){seams=Math.max(seams,Math.abs(ar[(j*48)*stride+p]-ar[(j*48+47)*stride+p]),Math.abs(ar[j*stride+p]-ar[(47*48+j)*stride+p]));}}
if(delta<3||seams>.000002)throw Error('seam or variant '+role+' '+seams);all.push({role,deltaArrays:delta,seamMax:seams,hash:sha(a.arrays.C),heightRange:Math.max(...a.arrays.H)-Math.min(...a.arrays.H)});}
try{detail('bad',0,0)}catch(e){all.push({invalidRoleRejected:true})}
fs.writeFileSync('detail-proof.json',JSON.stringify(all,null,2));console.log(all)
