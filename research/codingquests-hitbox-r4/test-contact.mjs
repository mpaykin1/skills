import assert from 'node:assert/strict';import fs from 'node:fs';
import {CombatContacts,ImpactDispatcher} from './combat-contact.mjs';import {LocalHitPause} from './local-hit-pause.mjs';import {ContactSparks} from './contact-sparks.mjs';
const r=JSON.parse(fs.readFileSync('godot/native-receipt.json'));let checks=0,maxDirError=0;
const ck=(v,label)=>{checks++;assert(v,label)},eq=(a,b,label)=>{checks++;assert.deepEqual(a,b,label)};
function init(){let g=new CombatContacts();for(let i=1;i<=7;i++)ck(g.addActor(i,[1,4,6].includes(i)?1:2,i===3?20000:30000,i===2?500:1000),'actor setup');ck(g.invulnerable(2,4),'iFrame');ck(g.begin(1,1,0,2,4,3,12000,200,3,50000),'swing1');ck(g.begin(6,1,0,2,5,1,10000,150,3,50000),'swing6');return g}
const g=init(),g2=init(),lease=new LocalHitPause(),sparks=new ContactSparks(),dispatch=new ImpactDispatcher(),feedback=[];
for(let row of r.rows){const t=row.tick;if(t===6){ck(!g.begin(1,2,6,0,2,1,22000,300,2,50000),'recovery');ck(!g2.begin(1,2,6,0,2,1,22000,300,2,50000),'recovery 2')}if(t===9){ck(g.begin(1,2,9,0,2,1,22000,300,2,50000),'next epoch');ck(g2.begin(1,2,9,0,2,1,22000,300,2,50000),'next epoch 2')}
 let events=g.process(t,row.contacts.slice().reverse()),other=g2.process(t,row.contacts);eq(events,other,'canonical order vs reverse');eq(g.snapshot(),g2.snapshot(),'deterministic state');eq(g.snapshot(),row.snapshot,'actual native snapshot');
 eq(events.length,row.events.length,'native event count');
 for(let i=0;i<events.length;i++){let a=events[i],b=row.events[i];const {dir:da,...aa}=a,{dir:db,...bb}=b;eq(aa,bb,'native committed event');for(let k=0;k<2;k++){maxDirError=Math.max(maxDirError,Math.abs(da[k]-db[k]));ck(Math.abs(da[k]-db[k])<1e-6,'native unit direction')}}
 ck(lease.advance(Math.round(t*1e6/120))&&sparks.advance(t),'deterministic tick');dispatch.dispatch(events,lease,sparks,e=>feedback.push(e.event));dispatch.dispatch(events,lease,sparks,e=>feedback.push(e.event));
 eq(feedback,row.feedback,'exact feedback once');eq(sparks.snapshot().length,row.sparks,'actual native particles');eq(lease.frozen(2),row.frozen2,'actual native local pause');
}
eq(feedback,[1,2,3,4],'only committed events');eq(g.actors.get(2).hp,13000,'health'); 
let before=g.snapshot();let bad={attacker:1,target:2,epoch:2,collider:8,contact:[Infinity,0],dir:[1,0]},valid={...bad,contact:[1,2]};
ck(g.process(14,[valid,bad])===null,'malformed atomic');eq(g.snapshot(),before,'no partial mutation');ck(g.process(11,[])===null,'backwards clock');eq(g.snapshot(),before,'no mutation');
ck(g.removeActor(3)&&!g.addActor(3,2,100),'never reuse actor ID');
const cc=new CombatContacts();ck(cc.addActor(1,1,100)&&cc.addActor(2,2,100),'cancel ready');ck(cc.begin(1,1,0,2,4,0,10,0,0,0)&&cc.cancel(1,1,1),'cancel');let v={attacker:1,target:2,epoch:1,collider:1,contact:[0,0],dir:[0,0]};
eq(cc.process(2,[v]),[],'cancel no hit');ck(cc.begin(1,2,2,0,2,0,10,0,0,0),'new epoch');eq(cc.process(2,[v]),[],'stale old epoch');
v.epoch=2;let hit=cc.process(2,[v]);eq(hit[0].dir,[1,0],'zero direction no random');let ss=cc.snapshot();ck(cc.process(3,Array(513).fill(v))===null,'512 contact cap');eq(cc.snapshot(),ss,'cap atomic');
ck(cc.armor(2,0)&&cc.begin(1,3,4,0,2,0,20,0,0,0),"armor-zero trial");v.epoch=3;eq(cc.process(4,[v]),[],"armored contact not consumed");eq(cc.actors.get(2).hp,90,"armor protects");ck(cc.armor(2,1000)&&cc.process(5,[v]).length===1&&cc.actors.get(2).hp===70,"unblocked same epoch");ck(cc.removeActor(1)&&cc.process(5,[v]).length===0&&!cc.addActor(1,1,100),"removed source stale contact");
const stress=new CombatContacts();ck(stress.addActor(1,1,1e8)&&stress.addActor(2,2,1e8),'stress registry');let e={attacker:1,target:2,epoch:1,collider:1,contact:[0,0],dir:[1,0]};for(let i=0;i<10000;i++){let t=i*3;e.epoch=i+1;ck(stress.begin(1,i+1,t,0,1,1,1,0,0,0),'stress epoch');let hit=stress.process(t,[e,{...e,collider:2},e]);ck(hit.length===1&&hit[0].event===i+1,'one hit per epoch');ck(stress.process(t+2,[]).length===0&&stress.attacks.size===0,'bounded retired attack');}
eq(stress.actors.get(2).hp,1e8-10000,'10000 exact damage, no leak');
for(let bad of [NaN,Infinity,-1,.5,Number.MAX_SAFE_INTEGER]){ck(stress.process(bad,[])===null,'invalid clock');}
const result={checks,nativeChecks:r.checks,nativeActualContactObservations:r.actualOverlaps,nativeCommittedEvents:r.accepted.length,orderedReplayRows:r.rows.length,stressEpochs:10000,maxDirectionError:maxDirError,feedback,retiredAttacks:stress.attacks.size,sourceBaseline:r.sourceBaseline,worldTimeScale:r.globalTimeScale,frozenOutsideTicks:r.frozenOutsideTicks};
console.log(JSON.stringify(result,null,2));fs.writeFileSync('js-receipt.json',JSON.stringify(result,null,2));
