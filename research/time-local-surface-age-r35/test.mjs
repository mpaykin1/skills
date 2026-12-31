import assert from 'node:assert/strict';
const {TemporalEngine}=await import(process.env.META_TEMPORAL_CORE||new URL('../../meta-assets/projects/meta-time-manipulation-engine/core/meta-time-core.mjs',import.meta.url));
import {createSurfaceAge} from './surface-age.mjs';
const local=createSurfaceAge({owner:'material-A',roles:[10,11],maxDistance:12}),zone='surface-age';let world=0,checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const e=new TemporalEngine({capacity:62,limitBytes:8192,stepHz:30,capture:id=>id===zone?local.capture():new Uint32Array([world]),restore:(id,objs,b)=>{if(id===zone)local.restore(b);else world=new DataView(b.buffer,b.byteOffset,4).getUint32(0,true)},validate:id=>id===zone?local.valid():world>=0,simulate:id=>{if(id===zone)local.simulate();else world++}});
e.registerZone('world',{objects:['independent-world'],rate:1});e.registerZone(zone,{objects:['material-A'],rate:0,capacity:62,limitBytes:4096});
for(const x of [null,{owner:'wrong',role:10,distance:1},{owner:'material-A',role:13,distance:1},{owner:'material-A',role:10,distance:12.1},{owner:'material-A',role:10,distance:NaN}])eq(local.select(x),null);
assert.throws(()=>local.restore(new Uint8Array([255,255])));checks++;
const hit={owner:'material-A',role:10,distance:8},set=()=>e.setRate(zone,local.select(hit));set();
function tick(){const r=e.step().find(x=>x.id===zone);e.setRate(zone,local.settle(r));eq(local.scalarFor('other',10),0);eq(local.scalarFor('material-A',13),0)}
for(let i=1;i<=60;i++){tick();eq(local.state().age,i);eq(local.scalarFor('material-A',11),i/60)}
eq(local.state().rate,0);eq(e.history(zone).frames,61);set();
for(let i=59;i>=0;i--){tick();eq(local.state().age,i);eq(local.scalarFor('material-A',10),i/60)}
eq(local.state().rate,0);eq(world,120);eq(e.history(zone).tick,0);set();for(let i=0;i<20;i++)tick();set();for(let i=0;i<10;i++)tick();set();tick();eq(local.state().age,11);assert(e.history(zone).branch>0);checks++;
console.log(JSON.stringify({checks,status:'PASS_GENERIC_CPU',scope:'actual existing TemporalEngine, synthetic material selector; not renderer/device proof'}));
