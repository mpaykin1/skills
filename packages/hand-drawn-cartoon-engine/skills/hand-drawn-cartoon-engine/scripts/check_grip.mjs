import assert from 'node:assert/strict';
import {createPhysics} from './rapier2d.mjs';

const sim=await createPhysics({gravity:{x:0,y:0}});
try {
 sim.cabin('rail',{walls:[{x:1,y:0,hx:.2,hy:.3}]});
 const hand=sim.segment('hand',{position:{x:.51,y:0},length:.4,radius:.1});
 const grip={
  hand:'hand',support:'rail',tip:{x:.2,y:0},contactRadius:.2,
  stiffness:40,damping:1.8,maxForce:.01,maxStretch:.1,
 };
 assert.equal(sim.tryGrip('grip',grip),false);
 sim.advance(1/120);
 const before=sim.snapshot();
 assert.equal(sim.tryGrip('grip',grip),true);
 assert.deepEqual(sim.snapshot(),before);
 hand.setLinvel({x:-1,y:0},true);
 const {gripEvents}=sim.advance(1/120);
 assert.deepEqual(gripEvents.map(e=>[e.started,e.reason]),[[true,undefined],[false,'load']]);
 assert.equal(sim.isGripping('grip'),false);
} finally {
 sim.dispose();
}

let baseline;
for (const fps of [30,60,120]) {
 const {advanceCabin,drawPassenger}=await import('./capsule_demo.mjs?fps='+fps);
 for (let frame=0;frame<32*fps;frame++){
  advanceCabin(1/fps);
  if(frame===fps-1)assert.equal(drawPassenger().grip.held,true);
  if(frame===6*fps-1){
   assert.deepEqual(drawPassenger().grip,{held:false,starts:1,ends:1,lastEnd:'release'});
  }
 }
 const sample=drawPassenger();
 assert(sample.contacts>0);
 if(baseline)assert.deepEqual(sample,baseline);
 baseline=sample;
 console.log({fps,time:sample.time,contacts:sample.contacts,grip:sample.grip});
}
