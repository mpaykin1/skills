/** CPU harness — actual Three/GLTFLoader/Meshopt, actual upstream ESM, no browser/WebGL. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import * as THREE from 'three';
import {loadOwnerGLB,measureEnvelope,inspectLocalGLB,installBestiaryBridge,mountOwnerScene,authoredDungeonSurface} from './owner-bridge.mjs';
import {chitinR1Profile} from './chitin-profile.mjs';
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

const src4=process.argv[2]||'../../multilegged-r1/Chitin4-Compact.glb';
const src6=process.argv[3]||'../../multilegged-r1/Chitin6-Compact.glb';
const sceneFile=process.argv[4]||'../../Industrial-Noir-Viaduct-Component-Exact.glb';
const cityFile=process.argv[5]||'../../neon-city-r14-fracture/source-materials/city.glb';
const factoryFile=process.argv[6]||'../../neon-city-r14-fracture/source-materials/factory.glb';
const result={scope:'CPU source integration only; no native browser/render/gameplay acceptance',three:THREE.REVISION,assets:[],host:[],scene:{},nav:{},rejects:[]};
let failCount=0;
const rejects=(fn,name)=>{assert.throws(fn);result.rejects.push(name);failCount++;};
const rejectsAsync=async(fn,name)=>{await assert.rejects(fn);result.rejects.push(name);failCount++;};
const raw=[await fs.readFile(src4),await fs.readFile(src6)];
const assets=[];
for(let j=0;j<2;j++){
  const count=[4,6][j], data=raw[j], profile=chitinR1Profile(count);profile.expectedSHA256=sha(data);
  const begin=bitmapDecodes.length;
  const asset=await loadOwnerGLB(data,profile), envelope=measureEnvelope(asset,8);
  // Independent real decoded images must match each embedded GLB image byte hash.
  const {json,bin}=inspectLocalGLB(data);
  const expectedImages=json.images.map(i=>{const v=json.bufferViews[i.bufferView];return sha(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));});
  ok(bitmapDecodes.slice(begin).map(d=>d.encodedSHA256).sort().join()==expectedImages.sort().join(),'source encoded texture');
  ok(asset.skins===count,'skin count');
  for(const k of ['idle','walk','run'])ok(asset.clips.has(k),'clip');
  for(const events of Object.values(profile.footfalls))for(const e of events)ok(!!asset.scene.getObjectByName(e.bone),'real authored foot node '+e.bone);
  assets.push({asset,envelope});
  result.assets.push({count,bytes:asset.byteLength,inputSHA:sha(data),meshes:asset.meshes,skins:asset.skins,bones:asset.bones,clips:[...asset.clips].map(([name,c])=>({name,duration:c.duration,tracks:c.tracks.length})),envelope:{min:envelope.min,max:envelope.max,radius:envelope.radius,height:envelope.height,samples:envelope.samples},decodedImages:bitmapDecodes.slice(begin)});
}
rejects(()=>inspectLocalGLB(raw[0].subarray(0,60)),'truncated GLB');
await rejectsAsync(()=>loadOwnerGLB(raw[0],{...chitinR1Profile(4),expectedSHA256:'0'.repeat(64)}),'wrong source hash');
await rejectsAsync(()=>loadOwnerGLB(raw[0],{...chitinR1Profile(4),cycleDistance:{}}),'missing calibrated stride');

const scene=new THREE.Scene(),bus=new EventBus(),mods=new Map();
const camera=new THREE.PerspectiveCamera(50,1,.1,100);
camera.position.set(0,3,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
const engine={scene,bus,camera,clock:{frame:0,elapsed:0},quality:{tier:'low'},freshRand:makeRand,rand:makeRand,get:k=>mods.get(k)};
mods.set('terrain',{heightAt:()=>0,isWalkable:()=>true});
mods.set('ai',{}); // true upstream ownership branch, EntityAdapter drives it directly.
const bestiary=new Bestiary(engine);mods.set('bestiary',bestiary);await bestiary.init();
const original={spawn:bestiary.spawn,despawn:bestiary.despawn,update:bestiary.update,dispose:bestiary.dispose};
const bridge=installBestiaryBridge(engine,bestiary,e=>{const a=e.id.endsWith('#1')?assets[0]:assets[1];return {asset:a.asset,options:{envelope:a.envelope}};});
const events=[];const foots=[];bus.on('meta:visual-state',p=>events.push(p));bus.on('impact',p=>{if(p?.kind==='footfall')foots.push(p);});
const enemies=[bestiary.spawn('hellhound',{x:-.5,z:0},{seed:12}),bestiary.spawn('hellhound',{x:.5,z:0},{seed:13})];
ok(enemies.every(Boolean),'actual Bestiary.spawn');
for(let i=0;i<enemies.length;i++){
  const e=enemies[i],v=bridge.live.get(e),a=assets[i].asset,c=i===0?4:6;
  e.position.set(i===0?-.5:.5,0,0);e.speed=0;e.velocity.set(0,0,0);e.flash=0;e.dissolve=0;e.root.visible=true;e.setAnimState('idle',1);v.sync();ok(!!v&&v.active,'initial owner idle '+JSON.stringify({status:v?.status,visible:e.root.visible,mesh:e.mesh.visible,anim:e.animState,speed:e.speed,dead:e.dead,flash:e.flash}));
  const ref={hp:e.hp,radius:e.radius,height:e.height,skeleton:e.skeleton,mesh:e.mesh,position:e.position};
  const ad=new EntityAdapter(e); // exercised actual upstream hook, not a mock.
  const carrier=new Agent(engine,e);
  ok(carrier.adapter.root===e.root,'actual Agent wraps real host');
  // Actual upstream sStrike damage clock exercised without overriding damage.
  // R2 timings supplied by the author; no attack GLB or combat visual asserted.
  const atk={id:'test.cpu.contact.clock',danger:'melee',strike:.31,windup:.43,recover:.4,hitAt:.08,lunge:0,cooldown:1};carrier.attack=atk;
  const marker={duration:1.24,startContact:.5704,endContact:.6944};
  carrier.setState('windup',atk.windup);carrier.stateT=0;ok(mapAuthoredAttackTime(carrier,marker)===0,'author windup start');
  carrier.stateT=atk.windup;ok(mapAuthoredAttackTime(carrier,marker)===marker.startContact,'windup→strike continuity');
  carrier.setState('strike',atk.strike);let called=0,hitPose=null;
  const brain=new Brain({});const ctx={ai:{resolveAttack(a){called++;hitPose=mapAuthoredAttackTime(a,marker);},endTelegraph(){}}};
  for(let t=0;t<Math.round(atk.strike*60);t++){carrier.stateT=t/60;brain.sStrike(carrier,ctx,1/60);}
  ok(called===1&&hitPose>=marker.startContact&&hitPose<=marker.endContact,'single authoritative host damage within authored R2 window');
  carrier.stateT=atk.strike;ok(mapAuthoredAttackTime(carrier,marker)===marker.endContact,'strike→recover continuity');
  carrier.setState('recover',atk.recover);carrier.stateT=atk.recover;ok(Math.abs(mapAuthoredAttackTime(carrier,marker)-marker.duration)<1e-9,'author recovery end');
  result.attackClock={scope:'author timings only, upstream actual Brain.sStrike tested, R2 attack GLB not loaded or shown',hostOnlyHits:called,authoredTimeAtHostHit:hitPose,authoredContact:[marker.startContact,marker.endContact],duration:marker.duration};
  carrier.attack=null;
  const before=v.visual.getObjectByName('leg-0--1-knee').quaternion.clone();
  for(const name of ['idle','walk','run']){
    const speed=name==='idle'?0:a.cycleDistance[name]*v.scale*e.scale/a.clips.get(name).duration;
    const begin=foots.length;
    for(let t=0;t<90;t++){
      const dt=1/60;engine.clock.frame++;engine.clock.elapsed+=dt;
      // Native motion/anim hook updates authoritative host state first.
      ad.writeMotion(e.position.x,e.position.y,e.position.z+speed*dt,0,speed,dt);ad.writeYaw(Math.PI/2);ad.writeAnim(name,speed);
      // Keep CPU hook deterministic; no autonomous AI input in this harness.
      e.setAnimState(name,speed);
      bestiary.update(dt,engine.clock.elapsed);bus.flush();
      ok(v.active,'owner '+name+' active: '+v.status);
    }
    ok(!e.mesh.visible&&v.holder.visible,'source host only hidden during eligible animation');
    const footEvents=foots.slice(begin).filter(p=>p.metaOwner&&p.ownerId===e.id);
    if(name!=='idle')ok(footEvents.length>=c,'authored footfalls emitted');
    else ok(footEvents.length===0,'idle no events');
    result.host.push({id:e.id,profile:c,state:name,scale:v.scale,worldScale:v.scale*e.scale,rate:v.current?v.mixer.clipAction(a.clips.get(name)).getEffectiveTimeScale():null,footEvents:footEvents.length});
  }
  ok(before.angleTo(v.visual.getObjectByName('leg-0--1-knee').quaternion)>1e-4,'real quaternion changed');
  e.playAnim('attack_windup',1);ok(!v.active&&e.mesh.visible&&v.status==='host:unsupported:attack_windup','attack missing → upstream fallback');
  e.playAnim('attack',1);ok(!v.active,'no fake clip');
  e.playAnim('attack_recover',1);ok(!v.active,'no fake clip');
  e.setAnimState('run',1);e.speed=99;v.update(1/60);ok(v.status==='host:uncalibrated-speed','overspeed fail closed');
  e.dead=true;v.update(1/60);ok(!v.active&&e.mesh.visible,'death fallback');
  e.dead=false;
  ok(e.hp===ref.hp&&e.radius===ref.radius&&e.height===ref.height&&e.skeleton===ref.skeleton&&e.mesh===ref.mesh&&e.position===ref.position,'no host state/geometry/physics replacement');
}
// A clone's skeleton must not be the asset source's nor another actor's.
const first=bridge.live.get(enemies[0]);let sourceSkin,instSkin;
first.asset.scene.traverse(o=>{if(o.isSkinnedMesh&&!sourceSkin)sourceSkin=o;});first.visual.traverse(o=>{if(o.isSkinnedMesh&&!instSkin)instSkin=o;});
ok(instSkin.skeleton!==sourceSkin.skeleton&&instSkin.geometry===sourceSkin.geometry,'independent skeleton shared immutable geometry');
const prior=enemies[0], holder=first.holder;bestiary.despawn(prior,false);
ok(!holder.parent&&!prior.__metaOwnerVisual&&prior.mesh.visible,'pooled despawn restored');
const reused=bestiary.spawn('hellhound',{x:-.5,z:.1},{seed:14});
ok(reused===prior&&bridge.live.has(reused)&&bridge.live.get(reused).holder!==holder,'actual pool reuse gets fresh independent clone');
bridge.dispose();ok(bestiary.spawn===original.spawn&&bestiary.despawn===original.despawn&&bestiary.update===original.update&&bestiary.dispose===original.dispose,'upstream exact methods restored');ok(!reused.__metaOwnerVisual&&reused.mesh.visible,'visible host restored');
// A malformed selection must preserve the real upstream spawn and visible host.
const rejectBridge=installBestiaryBridge(engine,bestiary,e=>({asset:assets[0].asset,options:{envelope:{radius:0,height:0}}}));
const failed=bestiary.spawn('hellhound',{x:0,z:.3},{seed:15});bus.flush();
ok(!!failed&&failed.mesh.visible&&!failed.__metaOwnerVisual&&events.some(p=>p.id===failed.id&&p.status==='host:attachment-rejected'),'invalid visual keeps real host');
rejectBridge.dispose();
bestiary.dispose();

// Actual owner source component imported separately, decorative only.
const sceneData=await fs.readFile(sceneFile);
const sceneAsset=await loadOwnerGLB(sceneData,{id:'owner-viaduct',kind:'scene',expectedSHA256:sha(sceneData)});
rejects(()=>mountOwnerScene(engine,sceneAsset,{}),'implicit playable scene blocked');
const group=mountOwnerScene(engine,sceneAsset,{decorativeOnly:true,position:[9,0,0],yaw:.13,scale:1});
ok(group.root.parent===scene,'actual original geometry mounted');
ok(sceneAsset.scene.parent===null,'source tree immutable');
const env=measureEnvelope(sceneAsset,1);result.scene={kind:'real owner-authorized source component decorative-only',inputSHA:sha(sceneData),bytes:sceneAsset.byteLength,meshes:sceneAsset.meshes,worldTransform:group.root.position.toArray(),bounds:{min:env.min,max:env.max}};
result.scene.components=[];
for(const [id,file,pos] of [['city',cityFile,[12,0,0]],['factory',factoryFile,[15,0,0]]]){
 const buf=await fs.readFile(file), start=bitmapDecodes.length;
 const model=await loadOwnerGLB(buf,{id,kind:'scene',expectedSHA256:sha(buf)});
 const mounted=mountOwnerScene(engine,model,{decorativeOnly:true,position:pos});
 const {json,bin}=inspectLocalGLB(buf);
 const expected=json.images.map(i=>{const v=json.bufferViews[i.bufferView];return sha(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));});
 ok(bitmapDecodes.slice(start).map(x=>x.encodedSHA256).sort().join()===expected.sort().join(),'actual scene source image retained');
 let sourceMesh,instanceMesh;model.scene.traverse(o=>{if(o.isMesh&&!sourceMesh)sourceMesh=o;});mounted.root.traverse(o=>{if(o.isMesh&&!instanceMesh)instanceMesh=o;});
 ok(instanceMesh.geometry===sourceMesh.geometry&&instanceMesh.material===sourceMesh.material,'actual geometry/material instance reused, original immutable');
 result.scene.components.push({id,inputSHA:sha(buf),bytes:buf.length,meshes:model.meshes,textureHashes:expected,position:pos});
 bus.emit('scenario',{});ok(!mounted.root.parent,'source component lifecycle detached');mounted.dispose();
}
bus.emit('scenario',{});ok(!group.root.parent,'scene lifecycle exact detach');group.dispose();

// Independent single-layer authored fixture to exercise upstream collision and NavGrid.
// Not the actual viaduct's walkability.
const W=16,H=16,cell=.5,walk=new Uint8Array(W*H).fill(1),heights=new Float32Array(W*H),clearance=new Float32Array(W*H).fill(.5);
for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(i===0||j===0||i===W-1||j===H-1||(i===7&&j>1&&j<H-2)){walk[j*W+i]=0;clearance[j*W+i]=0;}
const manifest={W,H,cell,originX:-4,originZ:-4,walk,heights,clearance,spawns:{player:[{x:-2,y:0,z:0}],enemy:[{x:2,y:0,z:0}]},sourceSHA256:'f'.repeat(64)};
const dungeon=authoredDungeonSurface(manifest);mods.set('dungeon',dungeon);
const pw=new PhysWorld(engine);pw.rebuild();
ok(pw.stats.source==='navMask'&&pw.stats.boxes>4,'real upstream wall construction');
const p0=makeContact();ok(pw.solveSphere(-.25,.95,0,.2,p0),'real physical blocked wall contact');
const p1=makeContact();ok(!pw.solveSphere(-2,.95,0,.2,p1),'real open corridor');
mods.set('physics',{world:pw});const nav=new NavGrid(engine,{cell:.5,span:8});nav.rebuild(0,0);
ok(nav.walk.some(v=>v===1)&&nav.walk.some(v=>v===0),'real navigation distinct cells');
ok(dungeon.spawnPoints('player')[0].x===-2,'authored spawn readback');
rejects(()=>authoredDungeonSurface({...manifest,walk:walk.subarray(0,3)}),'bad nav size');
rejects(()=>authoredDungeonSurface({...manifest,spawns:{player:[{x:-.25,y:0,z:0}],enemy:[{x:2,y:0,z:0}]}}),'blocked spawn');
result.nav={scope:'authored synthetic fixture, not extracted owner geometry',boxCount:pw.stats.boxes,source:pw.stats.source,gridCells:nav.walk.length,walkableCells:nav.walk.filter(x=>x===1).length,blockedContact:true,clearContact:false};
result.checkCount=checkCount;result.rejectCount=failCount;result.ownerFootfalls=foots.filter(p=>p.metaOwner).length;result.eventCount=events.length;
await fs.writeFile('cpu-receipt.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checkCount,failCount,actorProfiles:result.assets.map(a=>({count:a.count,skins:a.skins,bones:a.bones,clips:a.clips.map(c=>c.name),sizes:a.envelope})),host:result.host,ownerFootfalls:result.ownerFootfalls,scene:result.scene,nav:result.nav},null,2));
