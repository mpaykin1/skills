import * as T from 'three';
import {fabrics} from './source/src/surfaces.js';
import {newton} from './source/src/newton.js';
import {spruce} from './source/src/spruce.js';
import {glassware} from './source/src/glass.js';
import {presents} from './source/src/decor.js';
import {hunter} from './source/src/hunter.js';
import {dynamics,STEP} from './source/src/dynamics.js';
import {director} from './source/src/director.js';
import {vec} from './source/src/form.js';
const scene=new T.Scene(), F=fabrics(), u={time:{value:0},pixels:{value:720}}, gift=presents(scene,F),tree=spruce(scene,F,u,Array.from({length:7},()=>vec())),glass=glassware(scene,F,tree),cat=newton(scene,F);
const events=[];let i=0;const emit=(type,v)=>{if(type==='state'||type==='wave'||type==='ending')events.push([i,type,v])};
const physics=dynamics(tree,glass,emit,gift);const beam={position:vec(),ready:()=>false,active:false,stop:()=>{}};const world={cat,tree,physics,gift,fx:{beam}};const brain=hunter(world,emit),h=brain.s;const g={phase:'title',time:0,elapsed:0,after:0,night:0,wave:1,next:0,ending:null,outcome:null},alive=()=>glass.list.slice(0,3).filter(o=>!o.loose&&!o.broken).length;const seq=director({g,h,brain,physics,world,alive},emit);
const frames=[];const nativePose=cat.pose;
cat.pose=(f)=>{const copy={...f,feet:f.feet.toArray(),grip:f.grip?f.grip.toArray():null};frames.push({s:h.state,frame:copy})};
for(i=0;i<240;i++){g.time+=STEP;seq.tick(STEP);brain.draw()}
g.phase='playing';seq.enter();let lastShake=-99;
for(;i<18000;i++){g.time+=STEP;seq.tick(STEP);if(h.state==='clinging' && i-lastShake>14){brain.shake('y',((i/15)|0)%2?1:-1);lastShake=i;}brain.draw();if(g.ending&&g.after>1.9)break;}
cat.pose=nativePose;
const keys=Object.keys(frames[0].frame).filter(k=>k!=='feet'&&k!=='grip'), states=[...new Set(frames.map(f=>f.s))];
window.capture={frames,events,states,keys,step:STEP,three:T.REVISION,source:'c1b6c5c24a5fa6f10e59cc63b1a6d4a109deb139',status:{next:g.next,phase:g.phase,ending:g.ending}};
document.body.textContent=JSON.stringify({count:frames.length,states,events,status:window.capture.status});
