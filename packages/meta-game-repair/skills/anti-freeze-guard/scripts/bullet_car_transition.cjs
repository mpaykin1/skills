// Project adapter for Bullet Car 2; not a general game API.
const assert=require('assert/strict');let duration;
exports.setup=async p=>{await p.waitForFunction(()=>window.__v13&&window.__game,{timeout:60000});await p.click('#play');};
exports.observe=p=>p.evaluate(()=>({phase:__v13.state.phase,frames:__actionFrames}));
exports.act=async p=>{duration=await p.evaluate(()=>{const t=performance.now();__v13.skipTo('under');return performance.now()-t});await p.waitForTimeout(1000);};
exports.assertProgress=async(p,a,b)=>{assert(duration<250,'Synchronous transition stalls: '+duration+'ms');assert.equal(b.phase,'under');assert(b.frames>a.frames+2);console.log(JSON.stringify({synchronousTransitionMs:duration}));};
