/** CPU harness — actual Three/GLTFLoader/Meshopt, actual upstream ESM, no browser/WebGL. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import * as THREE from 'three';
import {loadOwnerGLB,measureEnvelope,inspectLocalGLB,installBestiaryBridge,bindAttackClockAfterAI,mountOwnerScene,authoredDungeonSurface} from './owner-bridge.mjs';
import {installChitinFamilies} from './chitin-family.mjs';
import {SPECIES,SPECIES_LIST} from '../upstream/src/chars/monsters/Species.js';
import {ARCHETYPES} from '../upstream/src/game/ai/Archetypes.js';
import {AI} from '../upstream/src/game/AI.js';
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
 {id:'meta-chitin-4-base',count:4,variant:'base',file:process.argv[2]||'../../multilegged-r2/Chitin4-base-Compact.glb'},
 {id:'meta-chitin-6-head',count:6,variant:'head',file:process.argv[3]||'../../multilegged-r2/Chitin6-head-Compact.glb'}];
const scene=new THREE.Scene(),bus=new EventBus(),mods=new Map(),camera=new THREE.PerspectiveCamera(50,1,.1,100);camera.position.set(0,3,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
const engine={scene,bus,camera,clock:{frame:0,elapsed:0},quality:{tier:'low'},freshRand:makeRand,rand:makeRand,get:k=>mods.get(k)};
mods.set('terrain',{heightAt:()=>0,isWalkable:()=>true});
const ai=new AI(engine);mods.set('ai',ai);const bestiary=new Bestiary(engine);mods.set('bestiary',bestiary);await bestiary.init();
const origIntegrate=ai._integrate,baseSpecies=SPECIES.hellhound,baseKeys=Object.keys(SPECIES),stockList=SPECIES_LIST.slice(),baseAttack=JSON.stringify(ARCHETYPES.scavenger.attacks);
const normal=bestiary.spawn('hellhound',{x:-1,z:0},{seed:111});
const families=[];const report={scope:'Actual upstream distinct species+AI._integrate+Agent+Bestiary+Brain CPU, no native or full interactive game',families:[]};
for(const input of inputs){const bytes=await fs.readFile(input.file),asset=await loadChitinR2(bytes,{...input,expectedSHA256:sha(bytes)}),envelope=measureEnvelope(asset,12);
 families.push({...input,asset,envelope,rateCap:1});}
const registry=installChitinFamilies({engine,bestiary,ai,SPECIES,ARCHETYPES,families});
ok(SPECIES.hellhound===baseSpecies&&JSON.stringify(ARCHETYPES.scavenger.attacks)===baseAttack,'stock immutable');ok(JSON.stringify(SPECIES_LIST)===JSON.stringify(stockList),'no change to random roster');
const normalAgain=bestiary.spawn('hellhound',{x:-2,z:0},{seed:111});
ok(normalAgain.species==='hellhound'&&!registry.live.has(normalAgain)&&normalAgain.mesh.visible&&!normalAgain.metaOwnerFamily,'normal hound never replaced');
for(const k of ['hp','radius','height','mass','moveSpeed'])ok(normalAgain[k]===normal[k],'same seed normal host stat '+k);
const nAgent=new Agent(engine,normalAgain);nAgent.anim='run';nAgent.state='chase';nAgent.vx=nAgent.maxSpeed;nAgent.vz=0;nAgent.pvx=nAgent.vx;nAgent.pvz=0;ai._integrate(nAgent,1/60);
ok(nAgent.speed===nAgent.maxSpeed&&nAgent.speed>4,'ordinary host actual integration untouched');
report.stock={id:normalAgain.id,hostSpeed:nAgent.speed,baseDamage:nAgent.arch.attacks[0].damage,baseLunge:nAgent.arch.attacks[0].lunge};
const tick=(e,a,dt)=>{engine.clock.frame++;engine.clock.elapsed+=dt;ai._integrate(a,dt);a.writeToEntity(dt,()=>0);bestiary.update(dt,engine.clock.elapsed);registry.live.get(e).sync();bus.flush();};
for(const f of families){
 const e=registry.spawn(f.id,{x:0,z:0},{seed:111});ok(e.species===f.id&&e.metaOwnerFamily===f.id&&e.id.startsWith(f.id+'#'),'actual unique upstream species');
 const v=registry.live.get(e),g=registry.calibration(e),a=new Agent(engine,e);ai.byEntity.set(e,a);
 ok(!!g&&a.maxSpeed===g.runCap,'real Agent reads calibrated per-instance gait');
 for(const k of ['hp','height','radius','mass'])ok(e[k]===normal[k],'owner family retains stock '+k);
 ok(a.arch.attacks[0].damage===nAgent.arch.attacks[0].damage&&a.arch.attacks[0].lunge===0&&nAgent.arch.attacks[0].lunge>0,'only own lunge constrained, damage unchanged');
 const motion=[];
 for(const name of ['walk','run']){
   a.anim=name;a.state='chase';a.vx=0;a.vz=0;a.pvx=0;a.pvz=0;e.setAnimState(name,1);
   const cap=name==='run'?g.runCap:g.walkCap,start=a.px;
   let activeFrames=0,max=0,min=Infinity;
   for(let i=0;i<90;i++){a.pvx=a.vx;a.pvz=a.vz;a.vx=100;a.vz=0;tick(e,a,1/60);max=Math.max(max,a.speed);min=Math.min(min,a.speed);ok(v.active&&v.current===name,'calibrated owner always visible '+name+' '+v.status);activeFrames++;ok(a.speed<=cap+1e-8,'source stride rate cap');}
   const dist=a.px-start;ok(Math.abs(dist-cap*90/60)<1e-6,'actual upstream path length fits source stride');
   motion.push({state:name,frames:activeFrames,cap,min,max,actualDistance:dist,sourceRate:v.mixer.clipAction(f.asset.clips.get(name)).getEffectiveTimeScale()});
 }
 // Real Brain commits the original inherited damage once, at the real owner contact frame.
 const atk={...a.arch.attacks[0]};a.attack=atk;
 let hits=0,hitTime=null;const brain=new Brain({});
 const context={ai:{resolveAttack(x){hits++;hitTime=mapAuthoredAttackTime(x,{duration:f.asset.clips.get('attack').duration,startContact:f.asset.attackWindow[0],endContact:f.asset.attackWindow[1]});},endTelegraph(){}}};
 const phaseProof=[];for(const [state,dur,name] of [['windup',atk.windup,'attack_windup'],['strike',atk.strike,'attack'],['recover',atk.recover,'attack_recover']]){
  a.setState(state,dur);let start=[a.px,a.pz];a.anim=name;
  for(let i=0;i<Math.ceil(dur*60);i++){a.stateT=i/60;if(state==='strike')brain.sStrike(a,context,1/60);a.pvx=a.vx;a.pvz=a.vz;a.vx=42;a.vz=0;tick(e,a,1/60);ok(v.active&&v.current==='attack','actual source attack visible after real integrate');ok(a.speed===0,'no external attack lunge');}
  ok(a.px===start[0]&&a.pz===start[1],'planted root not shifted');
  phaseProof.push({state,frames:Math.ceil(dur*60),sourceTime:v.attackTime});
 }
 ok(hits===1&&hitTime>=f.asset.attackWindow[0]&&hitTime<=f.asset.attackWindow[1],'one actual inherited attack resolver call inside authored window');
 a.attack=null;a.setState('chase');a.anim='run';a.vx=99;a.vz=0;tick(e,a,1/60);ok(v.active&&v.current==='run','recovery resumes visible calibrated run');
 report.families.push({id:f.id,inputSHA:sha(await fs.readFile(f.file)),hostId:e.id,hp:e.hp,mass:e.mass,radius:e.radius,height:e.height,damage:atk.damage,externalLunge:atk.lunge,calibration:g,motion,attack:{phases:phaseProof,hits,hitTime,sourceWindow:f.asset.attackWindow},envelopeSamples:f.envelope.samples});
 ai.byEntity.delete(e);
}
registry.dispose();ok(JSON.stringify(Object.keys(SPECIES))===JSON.stringify(baseKeys)&&ai._integrate===origIntegrate,'registry exact teardown');ok(normal.mesh.visible&&normalAgain.mesh.visible&&SPECIES.hellhound===baseSpecies,'ordinary host remains');
bestiary.dispose();report.checkCount=checkCount;await fs.writeFile('family-receipt.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
