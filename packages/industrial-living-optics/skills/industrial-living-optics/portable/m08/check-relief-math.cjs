'use strict';
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const sourceCode=fs.readFileSync(__dirname+'/relief-light.js','utf8');
const ctx=vm.createContext({});
vm.runInContext(sourceCode+';globalThis.plan=m08ReliefPlan;',ctx);
function v(x,y,z){return{x,y,z,distanceTo:o=>Math.hypot(x-o.x,y-o.y,z-o.z)}}
const src={base:28,position:v(3,4.58,2.67),receiver:v(1.46,2.95,2.24+.395)};
const A={base:24},B={base:28},pairs=[[{x:A},{x:B}],[{x:src},{x:B}],[{x:A},{x:src}],[{x:A}],[]];
let tests=0,maxScale=0,transferAtZero=true;
for(let p of pairs)for(let i=0;i<=1600;i++){
 const w=i/1600,r=ctx.plan(p,src,w,true),off=ctx.plan(p,src,w,false);
 assert.equal(off.entries.length,p.length);for(let j=0;j<p.length;j++){assert.equal(off.entries[j].x,p[j].x);assert.equal(off.entries[j].scale,1)}
 assert(r.entries.length<=2);assert(r.requested>=28&&r.requested<=28*2.35+1e-12);
 for(let e of r.entries){if(!e)continue;assert(Number.isFinite(e.scale)&&e.scale>=0&&e.scale<=2.35+1e-12);maxScale=Math.max(maxScale,e.scale)}
 if(p.length===2&&p.every(e=>e.x!==src)&&Math.abs(w-.52)<1e-15){
  assert(r.transfer);assert.equal(r.entries[1].x,src);assert.equal(r.entries[1].scale,0);
 }
 if(w===0)for(let j=0;j<p.length;j++){assert.equal(r.entries[j].x,p[j].x);assert.equal(r.entries[j].scale,1)}
 tests++;
}
const dist=src.position.distanceTo(src.receiver);
console.log(JSON.stringify({tests,weights:1601,caseFamilies:pairs.length,maxScale,transferAtZero,physicalDistance:dist,requested:ctx.plan(pairs[0],src,1,true).requested,pointLightBudget:2}));
