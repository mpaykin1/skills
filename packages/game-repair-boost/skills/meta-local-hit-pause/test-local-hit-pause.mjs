import assert from 'node:assert/strict';
import {LocalHitPause} from './local-hit-pause.mjs';
const p=new LocalHitPause();
const result=[]; const ck=(value,name)=>{assert.ok(value,name);result.push(name)};
ck(p.begin([1,2],80000,1000),'first');
ck(p.advance(41000)&&p.frozen(1),'inside first');
ck(p.begin([2,3],150000,41000),'overlap');
ck(p.advance(81000)&&!p.frozen(1)&&p.frozen(2)&&p.frozen(3),'partial expiry');
ck(p.begin([2],10000,90000),'short overlap');
ck(p.advance(100000)&&p.frozen(2),'no early unfreeze');
ck(!p.advance(99999),'backward clock');
ck(!p.begin([4],200001,100000),'oversize');
ck(!p.begin([4,-1],80000,100000)&&!p.frozen(4),'atomic invalid');
ck(p.advance(191000)&&p.activeCount===0,'exact deadline');
ck(p.begin([1],80000,191000),'cancel setup');
p.cancelActor(1);ck(p.activeCount===0,'despawn');
ck(!p.begin([2],NaN,191000)&&!p.begin([2],100,NaN),'nonfinite');
ck(!p.begin([2],1,Number.MAX_SAFE_INTEGER),'overflow');
const sim = new LocalHitPause(), bodies=[{id:1,x:0,v:1.8},{id:2,x:0,v:1.8},{id:3,x:0,v:1.8}];
let outsideClock=0, maxFrozen=0, freezeSteps=0, resumeSteps=0;
for(let i=0;i<=180;i++){
 const now=1000000+i*8333;
 if(i===0)sim.begin([1,2],80000,now);
 if(i===5)sim.begin([1,2],150000,now);
 sim.advance(now);
 outsideClock+=.008333;
 const frozen=sim.frozen(1);
 for(const b of bodies)if(!sim.frozen(b.id))b.x+=b.v*.008333*.65;
 if(frozen){freezeSteps++;maxFrozen=Math.max(maxFrozen,Math.abs(bodies[0].x),Math.abs(bodies[1].x))}else resumeSteps++;
}
ck(maxFrozen===0&&freezeSteps>0&&resumeSteps>0,'fixed step local exact');
ck(bodies[2].x>bodies[0].x&&bodies[0].x===bodies[1].x,'outside moves, pair resumes');
ck(bodies.every(b=>b.v===1.8)&&sim.activeCount===0,'velocity exact and leases cleared');
const stress=new LocalHitPause();
for(let i=1;i<=10000;i++){
 const t=i*210000;assert.ok(stress.begin([i],80000,t));assert.ok(stress.advance(t+80000));assert.equal(stress.activeCount,0);
}
ck(stress.activeCount===0,'10k reused time leases cleared');
console.log(JSON.stringify({status:'PASS_SCOPED',checks:result,stressCycles:10000,fixedStep:{maxFrozen,freezeSteps,resumeSteps,outsideClock,bodies}},null,2));
