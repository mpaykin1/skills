import {sourceFlicker,qualifyDynamicBasis,combineQualifiedRadiance} from './dynamic-contract.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';
const rows=JSON.parse(fs.readFileSync(new URL('./overlap-receipt.json',import.meta.url)));let accepted=0,rejected=0;
for(const r of rows){try{qualifyDynamicBasis(r);assert.equal(r.region,3);accepted++;}catch(e){assert.notEqual(r.region,3);rejected++;}}
assert.equal(accepted,1);assert.equal(rejected,3);
const phases=JSON.parse(fs.readFileSync(new URL('./basis-receipt.json',import.meta.url))).tests.filter(r=>r.time!==null);for(const r of phases)assert(Math.abs(sourceFlicker(248,r.time)-r.q)<1e-12);
let min=1,max=0;for(let i=0;i<2000;i++){const q=sourceFlicker(248,i*.01);min=Math.min(min,q);max=Math.max(max,q);assert(q>=.64-1e-12&&q<=1+1e-12)}
assert.deepEqual(combineQualifiedRadiance([0,0,0],[1,0,0],1),[.12,0,0]);
for(const f of [()=>sourceFlicker(-1,1),()=>sourceFlicker(248,NaN),()=>qualifyDynamicBasis({...rows[1],sourceAlphaExact:false}),()=>combineQualifiedRadiance([0,0,0],[1,0,0],1.1),()=>combineQualifiedRadiance([1],[1,0,0],.8)])assert.throws(f);
console.log({actualQualifiedRegions:accepted,actualRejectedOverlap:rejected,actualSourcePhases:phases.length,analytic2000:[min,max],negativeRejected:5});
