import {sample,families,relief} from './weathered-materials.mjs';
import * as T from '../../monster-atlas-owner-source/qa/three/build/three.module.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
let proof=[];
for(const kind of families){let a=seed=>Array.from({length:128},(_,i)=>sample(kind,Math.sin(i*8)*.60,Math.cos(i*3.41)*.60,seed));let p=a(73),q=a(73),r=a(91);if(sha(p)!==sha(q)||sha(p)===sha(r)||!p.every(x=>[...x.c,x.h,x.r,x.metal].every(Number.isFinite)))throw Error(kind);
let g=relief(T,kind,73,64);if(g.boundingBox.max.z-g.boundingBox.min.z<=.002)throw Error('flat '+kind);proof.push({kind,repeat:sha(p),variant:sha(r),depthM:g.boundingBox.max.z-g.boundingBox.min.z,vertices:g.attributes.position.count})}
try{sample('bad',0,0)}catch(e){proof.push({unknownRejected:true})}
if(!proof.at(-1).unknownRejected)throw Error('unknown accepted');fs.writeFileSync('generator-proof.json',JSON.stringify(proof,null,2));console.log(proof);
