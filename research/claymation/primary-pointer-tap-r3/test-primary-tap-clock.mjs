import assert from 'node:assert/strict';import {createPrimaryTapClock} from './primary-tap-clock.mjs';
let t=500;const gate=createPrimaryTapClock(330,()=>t);
const tap=(x,p=true)=>gate.tap({isPrimary:p,timeStamp:x});
assert.equal(tap(100),'single');assert.equal(tap(250),'double');assert.equal(tap(260),'single');assert.equal(tap(590),'single');assert.equal(tap(600,false),'ignore');assert.equal(tap(640),'double');
gate.reset();assert.equal(tap(800),'single');assert.equal(tap(760),'single');assert.equal(tap(1090),'single');gate.reset();assert.equal(tap(NaN),'single');t=700;assert.equal(tap(NaN),'double');assert.throws(()=>createPrimaryTapClock(-1));console.log(JSON.stringify({checks:12,status:'PASS'}));
