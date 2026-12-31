import {envelope,worldEnvelope,separated} from './leaf-envelope.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
let tests=0;const file=process.argv[2];
if(file){
 const ls=JSON.parse(fs.readFileSync(file,'utf8'));for(const rows of Object.values(ls))for(const s of rows){
  const b=Buffer.from(s.data,'base64'),p=Array.from(new Float32Array(b.buffer,b.byteOffset,b.byteLength/4));const e=envelope(p,s.root,s.flex,s.wind);
  for(let i=0;i<s.flex.length;i++)for(let g=0;g<=40;g++)for(let w=0;w<=40;w++){
   let a=.6+.4*g/40,c=-1+2*w/40;for(let k=0;k<3;k++){const x=s.root[k]+(p[i*3+k]-s.root[k])*a+s.flex[i]*s.wind[k]*c*a;assert(x>=e.lo[k]-1e-12&&x<=e.hi[k]+1e-12);tests++}
  }
 }
}
let a=envelope([0,0,0,1,2,3],[0,0,0],[0,1],[.1,.2,.3]);let b=worldEnvelope(a,[1,0,0,0,0,1,0,0,0,0,1,0,20,0,0,1]);assert(separated(a,b));assert(!separated(a,a));assert.throws(()=>envelope([0,0],[],[],[]));assert.throws(()=>worldEnvelope(a,Array(16).fill(1)));
console.log(JSON.stringify({actualContinuousCoordinateSamples:tests,syntheticChecks:4,sourceOnly:true}));
