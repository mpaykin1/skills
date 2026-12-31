import assert from 'node:assert/strict';import {TemporalEngine} from '../core/meta-time-core.mjs';import {createWorldStasis} from './world-stasis.mjs';
let world=0,actor=0,checks=0;const st=createWorldStasis(),ids=['viaduct','district-fx','surface-age','stone-age'],values=Object.fromEntries(ids.map(k=>[k,0]));
const e=new TemporalEngine({capacity:256,limitBytes:65536,stepHz:30,capture:id=>new Uint32Array([values[id]]),restore:(id,objs,b)=>{values[id]=new DataView(b.buffer,b.byteOffset,4).getUint32(0,true)},validate:id=>values[id]>=0,simulate:id=>{values[id]++}});
ids.forEach((id,i)=>e.registerZone(id,{objects:['obj-'+id],rate:i%2===0?1:2}));const step=()=>{world+=st.worldDelta(1/30);st.fixedStep(()=>e.step(),()=>actor++)};
const get=()=>JSON.parse(JSON.stringify({world,val:values,h:ids.map(id=>e.history(id)),wallTick:e.wallTick}));
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};for(let i=0;i<12;i++)step();const old=get();st.toggle();
for(let i=0;i<120;i++){step();eq(get(),old)}eq(actor,132);st.toggle();step();eq(actor,133);eq(e.wallTick,old.wallTick+1);eq(values.viaduct,13);eq(values['district-fx'],26);eq(world,old.world+1/30);
e.setRate('viaduct',-1);step();eq(values.viaduct,12);
st.toggle();const s=get();for(let i=0;i<80;i++){step();eq(get(),s)}st.toggle();step();eq(values.viaduct,11);
for(let i=0;i<200;i++){const s=get();st.toggle();step();eq(get(),s);st.toggle();step();eq(e.wallTick,s.wallTick+1)}
for(const v of [NaN,-1,Infinity]){assert.throws(()=>st.worldDelta(v));checks++}
console.log(JSON.stringify({status:'PASS_GENERIC_CPU',checks,scope:'actual TemporalEngine synthetic four-zone stasis, no owner game/device claim'}))
