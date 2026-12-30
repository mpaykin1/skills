import assert from 'node:assert/strict';
import {LOCAL_REWIND_RATES,LOCAL_HISTORY_LIMIT,localRateDecision,localStepDecision} from './local-rewind.mjs';
const {TemporalEngine}=await import(process.argv[2]||'../core/meta-time-core.mjs');
let tick=0,other=0,occupied=false,rate=1;
const z='local',world='world';
const E=new TemporalEngine({capacity:LOCAL_HISTORY_LIMIT,stepHz:30,limitBytes:65536,
 capture:id=>new Uint32Array([id===z?tick:other]),
 restore:(id,objs,b)=>{const x=new DataView(b.buffer,b.byteOffset,4).getUint32(0,true);if(id===z)tick=x;else other=x},
 validate:()=>true,simulate:id=>{if(id===z)tick++;else other++}});
E.registerZone(world,{objects:['global-actor'],rate:1});E.registerZone(z,{objects:['local-emitter','local-gate'],rate:1});
function select(requested){let d=localRateDecision({requested,current:rate,history:E.history(z),occupied});if(d.accepted){rate=d.rate;E.setRate(z,rate)}return d}
function advance(n){for(let i=0;i<n;i++){const r=E.step().find(q=>q.id===z),d=localStepDecision({rate,outcome:r});if(d.rate!==rate){rate=d.rate;E.setRate(z,rate)}assert.equal(other,E.wallTick)}}
assert.deepEqual(LOCAL_REWIND_RATES,[-1,0,.5,1,2]);assert.equal(select(-1).reason,'oldest-retained');assert.equal(rate,0);advance(5);assert.equal(tick,0);
select(1);advance(210);assert.equal(tick,210);assert.equal(E.history(z).oldestTick,89);
select(-1);advance(95);assert.equal(tick,115);assert.equal(E.history(z).branch,0);
select(0);occupied=true;assert.equal(select(-1).reason,'protected-envelope');advance(6);assert.equal(tick,115);occupied=false;
select(1);advance(30);assert.equal(tick,145);assert.equal(E.history(z).branch,1);assert.equal(E.history(z).newestTick,145);
select(-1);advance(60);assert.equal(tick,89);assert.equal(rate,0);assert.equal(E.history(z).frames,57);
let neg=0;for(const fn of [()=>localRateDecision({requested:NaN,current:0,history:E.history(z)}),()=>localRateDecision({requested:-2,current:0,history:E.history(z)}),()=>localRateDecision({requested:-1,current:0,history:{tick:0,oldestTick:1,newestTick:2}}),()=>localStepDecision({rate:-1,outcome:null})]){assert.throws(fn);neg++}
assert.equal(localStepDecision({rate:-1,outcome:{ok:false}}).reason,'host-validation');
console.log(JSON.stringify({status:'PASS',history:E.history(z),worldTick:other,wallTick:E.wallTick,branch:E.history(z).branch,negativeControls:neg,scope:'original generic adapter and actual META TemporalEngine; source-specific native evidence separate'},null,2))
