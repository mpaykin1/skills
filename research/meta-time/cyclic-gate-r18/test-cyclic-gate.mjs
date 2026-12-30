import assert from 'node:assert/strict';
import {lift,inside,clear,canEnter,canResume} from './cyclic-gate.mjs';
const s={x:1,z0:0,z1:1,thickness:.25,period:180,travel:2.03},r=.13,baseY=.035;
let q={enabled:true,restored:true,x:1,z:.5,y:0,tick:0,rate:1,baseY,s,r,bodyHeight:1.66};
assert.equal(lift(0,180,2.03),0);assert.equal(lift(90,180,2.03),2.03);assert.equal(lift(180,180,2.03),0);
assert.equal(inside(1,.5,s,r),true);assert.equal(inside(.7,.5,s,r),false);
assert.equal(clear(0,baseY,0,s),false);assert.equal(clear(90,baseY,0,s),true);
for(let tick=0;tick<360;tick++)for(const rate of [.5,1,2])assert.equal(canEnter({...q,tick,rate}),false);
assert.equal(canEnter({...q,tick:0,rate:0}),false);
assert.equal(canEnter({...q,tick:90,rate:0}),true);
assert.equal(canEnter({...q,restored:false}),true);assert.equal(canEnter({...q,x:.7}),true);
assert.equal(canResume({...q,rate:0,nextRate:1}),false);
assert.equal(canResume({...q,rate:0,nextRate:1,x:1.5}),true);
assert.throws(()=>lift(-1,180,2));
console.log('PASS 1080 moving-phase checks + 14 boundary and state checks')
