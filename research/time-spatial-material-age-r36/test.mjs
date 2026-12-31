import assert from 'node:assert/strict';
import {TemporalEngine} from '../core/meta-time-core.mjs';
import {createSpatialAge} from './spatial-age.mjs';
const local=createSpatialAge({owner:'auth-source',center:[0,0,0]}),zone='local';let world=0,checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const e=new TemporalEngine({capacity:62,limitBytes:8192,stepHz:30,capture:id=>id===zone?local.capture():new Uint32Array([world]),restore:(id,objs,b)=>{if(id===zone)local.restore(b);else world=new DataView(b.buffer,b.byteOffset,4).getUint32(0,true)},validate:id=>id===zone?local.valid():world>=0,simulate:id=>{if(id===zone)local.simulate();else world++}});
e.registerZone('world',{objects:['world'],rate:1});e.registerZone(zone,{objects:['auth-source'],rate:0,capacity:62,limitBytes:4096});
const hit={owner:'auth-source',triangle:32,position:[.25,.35,.9],distance:2};
for(const x of [null,{...hit,owner:'other'},{...hit,position:[1.16,0,0]},{...hit,distance:5.1},{...hit,triangle:-1},{...hit,distance:NaN}])eq(local.select(x,true),null);
eq(local.select(hit,false),null);assert.throws(()=>local.restore(new Uint8Array([255,255])));checks++;
const set=()=>e.setRate(zone,local.select(hit,true));set();
const hidden={age:0,center:[0,0,0],radius:1.24};
function tick(){const r=e.step().find(x=>x.id===zone);e.setRate(zone,local.settle(r));eq(local.uniforms('other',true),hidden);eq(local.uniforms('auth-source',false),hidden)}
for(let i=1;i<=60;i++){tick();eq(local.state().age,i);eq(local.uniforms('auth-source',true).age,i/60)}
eq(local.state().rate,0);eq(e.history(zone).frames,61);set();
for(let i=59;i>=0;i--){tick();eq(local.state().age,i);eq(local.uniforms('auth-source',true).age,i/60)}
eq(local.state().rate,0);eq(world,120);eq(e.history(zone).tick,0);set();for(let i=0;i<20;i++)tick();set();for(let i=0;i<10;i++)tick();set();tick();eq(local.state().age,11);assert(e.history(zone).branch>0);checks++;
console.log(JSON.stringify({checks,status:'PASS_GENERIC_CPU',scope:'actual TemporalEngine, synthetic local material contract; not game or device proof'}));
