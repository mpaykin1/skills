/** CPU harness — actual Three/GLTFLoader/Meshopt, actual upstream ESM, no browser/WebGL. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import * as THREE from 'three';
import {loadOwnerGLB,measureEnvelope,inspectLocalGLB,installBestiaryBridge,bindAttackClockAfterAI,mountOwnerScene,authoredDungeonSurface} from './owner-bridge.mjs';
import {loadChitinR2} from './chitin-r2-profile.mjs';
import {EventBus} from '../upstream/src/core/EventBus.js';
import {makeRand} from '../upstream/src/core/Rand.js';
import {Bestiary} from '../upstream/src/chars/Bestiary.js';
import {mapAuthoredAttackTime} from './attack-clock.mjs';
import {Brain} from '../upstream/src/game/ai/Brain.js';
import {Agent, EntityAdapter} from '../upstream/src/game/ai/Agent.js';
import {PhysWorld,makeContact} from '../upstream/src/combat/physics/World.js';
import {NavGrid} from '../upstream/src/game/ai/NavGrid.js';

const sha=b=>createHash('sha256').update(b).digest('hex');
let checkCount=0;const ok=(cond,msg)=>{assert.ok(cond,msg);checkCount++;};
globalThis.self=globalThis;
globalThis.ProgressEvent??=class ProgressEvent{constructor(type,init){this.type=type;Object.assign(this,init);}};
const bitmapDecodes=[];
globalThis.createImageBitmap=async(blob)=>{
  const buf=Buffer.from(await blob.arrayBuffer());
  const p=spawnSync('python',['-c',`import sys,io,struct
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read())); im.load(); im=im.convert("RGBA")
sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())`],{input:buf,maxBuffer:40*1024*1024});
  if(p.status!==0)throw Error('Pillow could not decode image: '+p.stderr);
  const width=p.stdout.readUInt32LE(0),height=p.stdout.readUInt32LE(4),data=new Uint8Array(p.stdout.buffer,p.stdout.byteOffset+8,p.stdout.length-8);
  assert.equal(data.byteLength,width*height*4);
  bitmapDecodes.push({width,height,encodedSHA256:sha(buf),rgbaSHA256:sha(data)});
  return {width,height,data,close(){}};
};

const inputs=[
 {count:4,variant:'base',file:process.argv[2]||'../../multilegged-r2/Chitin4-base-Compact.glb'},
 {count:6,variant:'head',file:process.argv[3]||'../../multilegged-r2/Chitin6-head-Compact.glb'}
];
const report={scope:'R2 owner attack preview with real upstream Bestiary, Agent, Brain.sStrike; CPU no native WebGL or full AI combat/game',profiles:[]};
const scene=new THREE.Scene(),bus=new EventBus(),mods=new Map(),camera=new THREE.PerspectiveCamera(50,1,.1,100);
camera.position.set(0,3,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
const engine={scene,bus,camera,clock:{frame:0,elapsed:0},quality:{tier:'low'},freshRand:makeRand,rand:makeRand,get:k=>mods.get(k)};
mods.set('terrain',{heightAt:()=>0,isWalkable:()=>true});
const ai={byEntity:new Map(),update(){}};mods.set('ai',ai);
const bestiary=new Bestiary(engine);mods.set('bestiary',bestiary);await bestiary.init();
for(const input of inputs){
 const buf=await fs.readFile(input.file),profile=await loadChitinR2(buf,{...input,expectedSHA256:sha(buf)}),envelope=measureEnvelope(profile,12);
 const bridge=installBestiaryBridge(engine,bestiary,e=>({asset:profile,options:{envelope,mode:'attack-preview',agentLookup:x=>ai.byEntity.get(x)}}));
 const unbindAI=bindAttackClockAfterAI(ai,bridge);
 const e=bestiary.spawn('hellhound',{x:0,z:0},{seed:15+input.count}),v=bridge.live.get(e);
 ok(!!e&&!!v,'actual Bestiary spawn with R2');
 const agent=new Agent(engine,e);ai.byEntity.set(e,agent);
 const ad=new EntityAdapter(e),brain=new Brain({});
 const clips=[...profile.clips].map(([name,c])=>({name,duration:c.duration,tracks:c.tracks.length,keys:c.tracks.reduce((a,t)=>a+t.times.length,0)}));
 const base={hp:e.hp,height:e.height,radius:e.radius,host:e.skeleton,mesh:e.mesh,position:e.position};
 const selected='leg-0-'+(input.count===4?'1':'-1')+'-ankle',claw=v.visual.getObjectByName(selected);
 ok(!!claw,'actual source planted/claw bone');
 const positions=[],samples=[];let hits=0,hitAt=null,hitProxyPose=null;
 const atk={id:'r2-bridge-preview',danger:'melee',shape:'cone',strike:.31,windup:.43,recover:.4,hitAt:.08,lunge:0,cooldown:1};agent.attack=atk;
 const ctx={ai:{resolveAttack(a){hits++;hitAt=mapAuthoredAttackTime(a,{duration:profile.clips.get('attack').duration,startContact:profile.attackWindow[0],endContact:profile.attackWindow[1]});},endTelegraph(){}}};
 const runPhase=(state,duration,name)=>{
   agent.setState(state,duration);
   const ticks=Math.ceil(duration*60);
   for(let q=0;q<ticks;q++){
     agent.stateT=q/60;
     if(state==='strike')brain.sStrike(agent,ctx,1/60);
     const expected=mapAuthoredAttackTime(agent,{duration:profile.clips.get('attack').duration,startContact:profile.attackWindow[0],endContact:profile.attackWindow[1]});
     e.setAnimState(name,1);agent.setAnim(name);
     const dt=1/60;engine.clock.frame++;engine.clock.elapsed+=dt;
     bestiary.update(dt,engine.clock.elapsed);ai.update(dt);bus.flush();
     ok(v.active&&v.holder.visible&&!e.mesh.visible,'real R2 attack visible '+state+':'+v.status);
     const action=v.mixer.clipAction(profile.clips.get('attack'));
     ok(Math.abs(action.time-expected)<1e-7,'actual sampled attack action follows host clock');
     v.holder.updateWorldMatrix(true,true);const p=claw.getWorldPosition(new THREE.Vector3()).toArray();ok(p.every(Number.isFinite),'actual finite claw pose');
     positions.push(p);samples.push({state,t:agent.stateT,authoredTime:action.time});
     if(state==='strike'&&hits&&hitProxyPose===null)hitProxyPose={actionTime:action.time,claw:p};
   }
 };
 runPhase('windup',atk.windup,'attack_windup');runPhase('strike',atk.strike,'attack');runPhase('recover',atk.recover,'attack_recover');
 ok(hits===1&&hitAt>=profile.attackWindow[0]&&hitAt<=profile.attackWindow[1],'real upstream exactly one hit in source contact window');
 const maxMovement=Math.max(...positions.map(p=>Math.hypot(...p.map((x,i)=>x-positions[0][i]))));ok(maxMovement>.025,'real imported claw moved');
 ok(e.hp===base.hp&&e.height===base.height&&e.radius===base.radius&&e.skeleton===base.host&&e.mesh===base.mesh&&e.position===base.position,'authoritative host not replaced');
 // Host overspeed must fail closed; source calibration effective time scale should be 1 for correct world travel.
 agent.attack=null;agent.setState('chase');e.setAnimState('run',1);
 const speed=profile.cycleDistance.run*v.scale*e.scale/profile.clips.get('run').duration;
 ad.writeMotion(e.position.x,e.position.y,e.position.z,0,speed,1/60);v.update(1/60);
 const calibratedRate=v.mixer.clipAction(profile.clips.get('run')).getEffectiveTimeScale();
 ok(v.active&&Math.abs(calibratedRate-1)<1e-9,'calibrated source R2 gait recovers after attack');
 const usualHostSpeed=e.aiHint.speed;e.speed=usualHostSpeed;v.update(1/60);ok(!v.active&&v.status==='host:uncalibrated-speed','ordinary host speed too fast—no forced sliding');
 // Cancel mid-windup: no host hit is emitted by bridge itself.
 agent.attack=atk;agent.setState('windup',atk.windup);agent.stateT=.09;e.setAnimState('attack_windup',1);v.sync();ok(v.active,'cancel fixture begins attack');
 agent.attack=null;agent.setState('idle');e.speed=0;e.setAnimState('idle',1);v.sync();ok(v.active&&v.current==='idle'&&hits===1,'cancel has no duplicated damage');
 report.profiles.push({count:input.count,variant:input.variant,inputSHA:sha(buf),bytes:buf.length,bones:profile.bones,skins:profile.skins,clips,envelope:{height:envelope.height,radius:envelope.radius,samples:envelope.samples},hostSampleCount:samples.length,clawMaxDisplacement:maxMovement,hostHitCount:hits,authoredTimeAtHit:hitAt,hitProxyPose,calibratedRunSpeed:speed,hostRunSpeed:usualHostSpeed,calibratedRate,ordinaryHostSpeedFallback:true,sourceWindow:profile.attackWindow,attackTimeSamples:samples});
 unbindAI();bridge.dispose();bestiary.despawn(e,true);ai.byEntity.delete(e);ok(e.mesh.visible,'original actor restored on detach');
}
bestiary.dispose();report.checkCount=checkCount;report.decodedImages=bitmapDecodes;
await fs.writeFile('r2-attack-receipt.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({checks:checkCount,profiles:report.profiles.map(({attackTimeSamples,...o})=>o)},null,2));
