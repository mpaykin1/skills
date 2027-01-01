import assert from 'node:assert/strict';import {resolveSpatialField} from './temporal-field.mjs';
let checks=0;for(let i=0;i<500;i++){
 const center=[i*.17,-i*.23],half=[.4+i*.0001,.3],position=[center[0],i*.04,center[1]],support=()=>({original:true,y:position[1]}),base={enabled:true,position,center,half,support,excluded:()=>false,manualRate:1,leaseHeld:false};
 const a=resolveSpatialField(base);assert.deepEqual(a,{inside:true,applied:true,effectiveRate:.5});checks++;
 for(const rate of [-1,0,.5,2]){const r=resolveSpatialField({...base,manualRate:rate});assert(r.inside&&!r.applied&&r.effectiveRate===rate);checks++;}
 for(const v of [{enabled:false},{excluded:()=>true},{position:[position[0]+half[0]*1.1,position[1],position[2]]},{support:()=>null},{support:()=>({original:false,y:position[1]})},{support:()=>({original:true,y:position[1]+.1})}]){let r=resolveSpatialField({...base,...v});assert(!r.inside&&!r.applied&&r.effectiveRate===1);checks++;}
 assert.equal(resolveSpatialField({...base,leaseHeld:true}).effectiveRate,1);checks++;
}
for(const bad of [{position:[NaN,0,0]},{half:[0,1]},{manualRate:3}]){assert.throws(()=>resolveSpatialField({enabled:true,position:[0,0,0],center:[0,0],half:[1,1],support:()=>({original:true,y:0}),excluded:()=>false,manualRate:1,leaseHeld:false,...bad}));checks++}
console.log(JSON.stringify({checks,scope:'portable synthetic spatial guard, real source runtime exercised in private CPU/native receipts'}));
