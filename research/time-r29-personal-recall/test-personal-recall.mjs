import assert from 'node:assert/strict';
import {createPersonalRecall} from './personal-recall.mjs';
let pos={x:0,y:1,z:0},world=0,blocked=false,support=true,rollbacks=0;
const r=createPersonalRecall(pos),p=()=>({...pos}),host={support:()=>support?1:null,attempt:(dx,dz)=>{if(blocked){pos.x+=dx/2;return{steps:0,position:p()}}pos.x+=dx;pos.z+=dz;return{steps:1,position:p()}},rollback:q=>{pos=q;rollbacks++}};
assert(!r.toggle());assert(!r.record(pos));
let expected=[p()];for(let i=0;i<140;i++){pos.x+=.056666666666;expected.push(p());r.record(pos)}assert.equal(r.probe().positions,121);
assert(r.toggle());for(let i=0;i<20;i++){world++;let q=r.tick(pos,host);assert(q.ok);pos=q.position;assert.deepEqual(pos,expected[139-i]);}
assert.equal(world,20);assert.equal(r.probe().positions,101);
blocked=true;let before=p();let q=r.tick(pos,host);assert(!q.ok&&q.reason==='current-collision');assert.deepEqual(pos,before);assert.equal(rollbacks,1);assert.equal(r.probe().positions,101);
blocked=false;support=false;assert(r.toggle());q=r.tick(pos,host);assert(!q.ok&&q.reason==='current-support');assert.deepEqual(pos,before);
support=true;pos.x+=.04;r.record(pos);assert.equal(r.probe().positions,102);
let rejects=0;for(const fn of [()=>createPersonalRecall({x:NaN,y:1,z:2}),()=>createPersonalRecall(pos,{capacity:122}),()=>r.record({x:Infinity,y:0,z:0})]){assert.throws(fn);rejects++}
console.log(JSON.stringify({status:'PASS_GENERIC_ADAPTER_ONLY',maxPositions:121,exactReturned:20,worldAdvance:20,rollbackChecks:1,currentSupportAndCollisionStop:true,branch:true,invalidRejected:rejects}));
