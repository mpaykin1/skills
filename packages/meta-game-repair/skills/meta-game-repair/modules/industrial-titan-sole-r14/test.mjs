import assert from 'node:assert/strict';import {calibrateSole,soleWeight} from './sole-calibration.mjs';
const v=[];for(let y=0;y<=20;y++)for(let z=0;z<7;z++)v.push([0,y/100,z/70]);const mask=v.map((x,i)=>i%7!==0);let n=0;
for(let i=0;i<=52;i++){const r=calibrateSole(v,mask,[0,0,.08],-i/10,.04,.19);assert(r.detMin>.7);assert(Math.abs(Math.min(...r.positions.filter((x,i)=>mask[i]&&v[i][1]<.19).map(x=>x[1])))<1e-12);for(let j=0;j<v.length;j++)if(!mask[j]||v[j][1]>=.19)assert.deepEqual(r.positions[j],v[j]);n++}
for(const a of [NaN,Infinity,-16,16])assert.throws(()=>calibrateSole(v,mask,[0,0,0],a,.04,.19));assert.throws(()=>soleWeight(0,.2,.1));assert.throws(()=>calibrateSole(v,v.map(()=>false),[0,0,0],0,.04,.19));console.log(JSON.stringify({valid:n,rejected:6}))
