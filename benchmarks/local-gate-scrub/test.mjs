import assert from 'node:assert/strict';import {createGateScrub} from './gate-scrub.mjs';
let n=0;const ok=x=>{assert(x);n++};const good={repaired:true,near:true,supported:true,inEnvelope:false,echo:false,frozen:false,clear:true,districtRate:1};
for(let w=0;w<180;w++){
 const q=createGateScrub();ok(q.phase(w)===w);
 for(const k of ['repaired','near','supported'])ok(!q.cycle(w,{...good,[k]:false}));
 for(const k of ['inEnvelope','echo','frozen'])ok(!q.cycle(w,{...good,[k]:true}));
 ok(q.cycle(w,good));ok(q.phase(w)===w);ok(q.bookmark()===null);
 for(let d=1;d<=30;d++){ok(q.step(w,{...good,districtRate:0})===(w-d+180)%180);ok(!q.canTraverse(w,good))}
 let phase=q.phase(w);ok(q.step(w,{...good,frozen:true})===phase);ok(q.cycle(w,good));ok(q.phase(w)===phase);
 for(let d=1;d<=30;d++){ok(q.step(w+d,good)===(phase+2*d)%180);ok(!q.canTraverse(w+d,{...good,districtRate:0}))}
 phase=q.phase(w+30);ok(!q.lock(w+30,{...good,clear:false}));ok(q.phase(w+30)===phase);
 ok(q.lock(w+30,good));ok(q.state(w+30).held&&q.state(w+30).rate===0);ok(q.phase(w+40)===phase);ok(q.canTraverse(w+40,good));ok(!q.unlock(w+40,{...good,inEnvelope:true}));ok(q.unlock(w+40,good));ok(q.phase(w+40)===phase);ok(q.phase(w+41)===(phase+1)%180);
 ok(q.cycle(w+41,good));q.step(w+42,good);phase=q.phase(w+42);ok(q.sync(w+42,{...good,near:false})===phase);ok(q.state(w+42).rate===0);ok(q.phase(w+43)===(phase+1)%180);
 ok(q.cycle(w+43,good));ok(q.cycle(w+43,good));phase=q.phase(w+43);ok(q.cycle(w+43,good));ok(q.state(w+43).rate===0&&q.phase(w+43)===phase)
}
for(const bad of [NaN,-1,1.1,Infinity])assert.throws(()=>createGateScrub().phase(bad))
console.log(JSON.stringify({checks:n,invalidClocks:4,scope:'independent policy synthetic; native source collision and rendering evidence separate'}))
