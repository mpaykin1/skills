import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {resolveClipContract,makeClipPlayer} from './clip-contract.mjs';
import {makeInterruptPlayer} from './clip-interrupt-r3.mjs';
const bytes=fs.readFileSync(process.argv[2]||'diagnostic-no-textures.glb'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function load(){
 const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const root=g.scene,clips=g.animations;assert.equal(clips.length,2);
 const index={schemaVersion:1,characters:{hand:{id:'hand',skeleton:{url:'/assets/hand.glb'},animationSource:{url:'/assets/hand.glb'},animations:clips.map((c,i)=>({id:i?'b':'a',sourceClipName:c.name,durationSec:c.duration,loop:i?'once':'repeat'})),defaults:{defaultAnimationId:'a',crossFadeSec:.15}}}};
 return {root,clips,index,contract:resolveClipContract(index,'hand',root,clips)};
}
function clipSHA(clips){
 const h=crypto.createHash('sha256');for(const c of clips){h.update(JSON.stringify([c.name,c.duration,c.blendMode]));for(const t of c.tracks){h.update(JSON.stringify([t.name,t.ValueTypeName,t.getInterpolation(),t.getValueSize()]));for(const v of [t.times,t.values])h.update(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))}}return h.digest('hex');
}
function capture(root,skin=true){
 root.updateMatrixWorld(true);const bones=[],verts=[],matrices=[],quats=[],V=new THREE.Vector3();let nb=0,nm=0;
 root.traverse(n=>{if(n.isBone){nb++;bones.push(...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray());quats.push(Math.abs(n.quaternion.length()-1));matrices.push(...n.matrixWorld.elements)}if(skin&&n.isSkinnedMesh){nm++;n.skeleton.update();let count=n.geometry.attributes.position.count,step=Math.max(1,Math.floor(count/24));for(let i=0;i<count;i+=step){n.getVertexPosition(i,V);n.localToWorld(V);verts.push(...V.toArray());}}});
 return {bones,verts,matrices,maxQuatError:Math.max(...quats),nb,nm};
}
const maxDiff=(a,b)=>{assert.equal(a.length,b.length);return Math.max(0,...a.map((v,i)=>Math.abs(v-b[i])))};
const delta=(a,b)=>({bones:maxDiff(a.bones,b.bones),world:maxDiff(a.matrices,b.matrices),skinM:maxDiff(a.verts,b.verts)});
const max=()=>({bones:0,world:0,skinM:0});
const merge=(a,b)=>{for(const k in a)a[k]=Math.max(a[k],b[k]);return a;};
let checks=0;const ck=(x,msg)=>{assert(x,msg);checks++};
function assertFinite(p){ck(p.bones.every(Number.isFinite)&&p.matrices.every(Number.isFinite)&&p.verts.every(Number.isFinite),'nonfinite actual transform');ck(p.maxQuatError<2e-5,'unnormalized actual bone rotation')}
function weights(i){return i.slots.reduce((s,q)=>s+q.effectiveWeight,0)}
function checkMix(p,root){
 const i=p.inspect(),q=capture(root);assertFinite(q);ck(i.slots.length>0&&i.slots.length<=8,'slot bound');ck(Math.abs(weights(i)-1)<1e-12,'effective weight sum');ck(i.slots.every(x=>x.weight>=0&&x.weight<=1&&Math.abs(x.effectiveWeight-x.weight)<1e-12&&x.time>=-1e-12&&x.time<=x.duration+1e-12&&x.tracksShared&&x.sourceTrackCount===78),'source slots/binding/time');return {i,q};
}
// Baseline R2 failure: rapid interruption at an actual partial mix.
const old=await load(),op=makeClipPlayer(old.contract,old.root);op.update(.23);op.play('b');op.update(.03);
const oldBefore=capture(old.root),ow0=[...op.actions.values()].map(x=>x.getEffectiveWeight());
ck(op.play('a'),'R2 interruption');op.update(0);const oldAfter=capture(old.root),ow1=[...op.actions.values()].map(x=>x.getEffectiveWeight()),oldJump=delta(oldBefore,oldAfter);
ck(oldJump.skinM>1e-4&&oldJump.bones>1e-3,'baseline bug not demonstrated');op.dispose();
// Repeat the identical source event sequence, R3 no zero-dt pose snap.
const r=await load(),initialDigest=clipSHA(r.clips),p=makeInterruptPlayer(r.contract,r.root);
p.update(.23);p.play('b');p.update(.03);const before=checkMix(p,r.root),a0=before.i.slots.find(x=>x.id==='a');
ck(p.play('a'),'re-enter A');p.update(0);const after=checkMix(p,r.root),newJump=delta(before.q,after.q),a1=after.i.slots.find(x=>x.id==='a');
ck(a0.serial===a1.serial&&a0.time===a1.time,'source A phase reset');ck(newJump.skinM<=1e-12&&newJump.bones<=1e-12&&newJump.world<=1e-12,'interruption snap');ck(Math.abs(weights(before.i)-weights(after.i))<1e-12,'weight change at interruption');
let eventJump=max(),stepMax=max(),movement=max(),maxWeightError=0,peakSlots=0,accepted=0,capacityRejects=0,reversals=0,retriggers=0;let prior=after.q;
for(let i=0;i<120;i++){p.update(.007);let q=checkMix(p,r.root);merge(movement,delta(before.q,q.q));merge(stepMax,delta(prior,q.q));prior=q.q;}
ck(p.inspect().slots.length===1,'slots not retired');ck(movement.skinM>.001,'actual movement absent');
// Exact source-only reference: same authored action with no fade or interruption.
const rA=await load(),rB=await load(),refP=makeInterruptPlayer(rA.contract,rA.root),refM=new THREE.AnimationMixer(rB.root),refAction=refM.clipAction(rB.clips[0]);refAction.setLoop(THREE.LoopRepeat,Infinity).setEffectiveWeight(1).play();
let refErr=max();for(let i=0;i<150;i++){refP.update(1/120);refM.update(1/120);merge(refErr,delta(capture(rA.root),capture(rB.root)));}ck(refErr.bones<=1e-12&&refErr.world<=1e-12&&refErr.skinM<=1e-12,'ordinary authored motion changed');refP.dispose();refM.stopAllAction();
// Once / reversed endpoint / replay as two real slots with shared authored tracks.
const q0=checkMix(p,r.root).q;ck(p.play('b',{retrigger:true}),'fresh B');p.update(0);merge(eventJump,delta(q0,checkMix(p,r.root).q));
for(let i=0;i<100;i++)p.update(.01);const completed=p.inspect().slots[0];ck(completed.id==='b'&&completed.paused&&Math.abs(completed.time-completed.duration)<1e-12,'once not clamped');
const endpoint=checkMix(p,r.root).q;ck(p.play('b'),'completed replay');p.update(0);let qq=checkMix(p,r.root);merge(eventJump,delta(endpoint,qq.q));ck(qq.i.slots.length===2&&qq.i.slots.some(x=>x.serial!==completed.serial&&x.time===0),'same clip replay not overlapped');
p.update(.045);const mid=checkMix(p,r.root);ck(p.reverse(),'reverse');p.update(0);const reversed=checkMix(p,r.root);merge(eventJump,delta(mid.q,reversed.q));let ts=reversed.i.slots.find(x=>x.serial===reversed.i.targetSerial).time;p.update(.01);let tr=p.inspect().slots.find(x=>x.serial===p.inspect().targetSerial).time;ck(tr<ts,'reverse did not move local time');p.update(.5);
// Explicit no-op same active loop, and zero-duration cut as distinct contract.
p.play('a',{fadeSec:0,direction:1});p.update(.08);ck(p.play('a')===false,'active loop restarted');ck(p.inspect().slots.length===1,'cut did not retire');
let seed=0x193d81;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<2400;i++){
 const id=rnd()<.5?'a':'b',choose=rnd(),before=checkMix(p,r.root),snap=JSON.stringify(before.i);let ret;
 try{
  if(choose<.14){ret=p.reverse();reversals++;}
  else if(choose<.45){ret=p.play(id,{retrigger:true,direction:rnd()<.5?-1:1});if(ret)retriggers++;}
  else ret=p.play(id,{direction:rnd()<.5?-1:1});
  if(ret)accepted++;
 }catch(e){if(!String(e).includes('slot capacity'))throw e;capacityRejects++;ck(JSON.stringify(p.inspect())===snap,'capacity rejection mutated state');}
 p.update(0);let after=checkMix(p,r.root);merge(eventJump,delta(before.q,after.q));maxWeightError=Math.max(maxWeightError,Math.abs(weights(after.i)-1));peakSlots=Math.max(peakSlots,after.i.slots.length);
 let dt=.004+rnd()*.047;if(i%31===0)dt=.2;p.update(dt);const next=checkMix(p,r.root);merge(stepMax,delta(after.q,next.q));merge(movement,delta(before.q,next.q));
}
ck(eventJump.bones<=1e-10&&eventJump.world<=1e-10&&eventJump.skinM<=1e-10,'rapid event zero-dt snap');ck(accepted>1000&&reversals>100&&retriggers>100&&capacityRejects>0,'stress coverage insufficient');ck(clipSHA(r.clips)===initialDigest,'source track values mutated');
p.update(1);ck(p.inspect().slots.length===1,'bounded slots not compacted');const beforeBad=JSON.stringify(p.inspect());for(const fn of [()=>p.play('unknown'),()=>p.play('a',{direction:0}),()=>p.play('a',{fadeSec:-.1}),()=>p.play('a',{retrigger:'true'}),()=>p.play('a',{noise:1}),()=>p.update(-.01),()=>p.update(NaN)]){assert.throws(fn);checks++;ck(JSON.stringify(p.inspect())===beforeBad,'malformed request mutated player');}
const invalid=await load();const cd=invalid.contract;const clone=cd.resolved[1].clip.clone();clone.tracks.pop();assert.throws(()=>makeInterruptPlayer({...cd,resolved:[cd.resolved[0],{...cd.resolved[1],clip:clone}]},invalid.root),/incompatible binding/);checks++;
const additive=cd.resolved[1].clip.clone();additive.blendMode=THREE.AdditiveAnimationBlendMode;assert.throws(()=>makeInterruptPlayer({...cd,resolved:[cd.resolved[0],{...cd.resolved[1],clip:additive}]},invalid.root),/additive/);checks++;
const duplicate=cd.resolved[1].clip.clone();duplicate.tracks.push(duplicate.tracks[0]);assert.throws(()=>makeInterruptPlayer({...cd,resolved:[cd.resolved[0],{...cd.resolved[1],clip:duplicate}]},invalid.root),/duplicate/);checks++;
const count=p.mixer.stats.actions.total;p.dispose();ck(p.mixer.stats.actions.total===0&&p.mixer.stats.bindings.total===0,'mixer leak');assert.throws(()=>p.update(0),/disposed/);checks++;
console.log(JSON.stringify({scope:'CPU actual Three AnimationMixer source-track/skin continuity only; no visual/device/contact/retarget claim',three:THREE.REVISION,checks,diagnosticSHA:sha(bytes),sourceClipSHA:initialDigest,sourceClips:r.clips.map(c=>({name:c.name,duration:c.duration,tracks:c.tracks.length})),actualBones:before.q.nb,actualSkinnedMeshes:before.q.nm,boneScalars:before.q.bones.length,sampledSkinVertices:before.q.verts.length/3,baselineR2:{beforeWeights:ow0,afterWeights:ow1,zeroDtPoseJump:oldJump},R3sameInterruption:{beforeWeights:before.i.slots.map(s=>s.weight),afterWeights:after.i.slots.map(s=>s.weight),sameSourceActionSerial:a0.serial===a1.serial,sameSourceTime:a0.time===a1.time,zeroDtPoseJump:newJump},ordinarySourceOnlyReferenceMaxError:refErr,stress:{events:2400,accepted,capacityRejects,reversals,retriggers,peakSlots,maxWeightError,maxZeroDtEventJump:eventJump,maxRealStepDelta:stepMax,maxActualMovement:movement,remainingMixerActionsBeforeDispose:count,disposedMixerActions:0},sourceTracksExactAfterStress:true,negativeTests:10},null,2));
