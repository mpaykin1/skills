/** META owner-art bridge, independent code. No upstream or private art bundled. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mapAuthoredAttackTime} from './attack-clock.mjs';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';

const finite=(v,n)=>{if(!Number.isFinite(v))throw Error('Invalid '+n);return v;};
const permittedExt=new Set(['EXT_meshopt_compression','KHR_mesh_quantization','KHR_materials_specular','KHR_materials_unlit','KHR_texture_transform','KHR_materials_clearcoat','KHR_materials_ior','KHR_materials_emissive_strength','KHR_materials_transmission','KHR_materials_volume']);
const copyBuffer=(v)=> v instanceof ArrayBuffer ? v.slice(0) : v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength);

/** Restrict to authorized, self-contained local GLB; no implicit fetches. */
export function inspectLocalGLB(input,maxBytes=32*1024*1024){
  const b=copyBuffer(input), d=new DataView(b);
  if (b.byteLength<20||b.byteLength>maxBytes||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==b.byteLength)
    throw Error('Invalid GLB header/length');
  const n=d.getUint32(12,true);
  if(n<=0||n%4||n+20>b.byteLength||d.getUint32(16,true)!==0x4e4f534a) throw Error('Invalid GLB JSON chunk');
  let j; try{j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n)));}catch{throw Error('Invalid GLB JSON');}
  for(const item of [...(j.buffers||[]),...(j.images||[])])
    if(item.uri!==undefined) throw Error('External/data URI rejected; embed data in GLB');
  for(const x of j.extensionsRequired||[]) if(!permittedExt.has(x))throw Error('Unsupported required extension: '+x);
  let bin=null, at=n+20;
  while(at<b.byteLength){ if(at+8>b.byteLength)throw Error('Truncated GLB');const len=d.getUint32(at,true),kind=d.getUint32(at+4,true);if(len%4||at+8+len>b.byteLength)throw Error('GLB chunk length');if(kind===0x004e4942){if(bin)throw Error('Duplicate BIN');bin=new Uint8Array(b,at+8,len);}at+=8+len;}
  if(!bin)throw Error('Missing BIN');
  if((j.buffers||[])[0]?.byteLength>bin.length)throw Error('BIN shorter than declaration');
  for(const s of j.images||[]){const v=j.bufferViews?.[s.bufferView];if(!v||v.buffer!==0||!['image/jpeg','image/png','image/webp'].includes(s.mimeType)||v.extensions?.EXT_meshopt_compression)throw Error('Unsupported embedded image');}
  return {buffer:b,json:j,bin};
}
export async function loadOwnerGLB(input,{id,kind='actor',cycleDistance,forwardYaw=0,expectedSHA256,footfalls,attackWindow}={}){
  if(!id||!['actor','scene'].includes(kind))throw Error('id/kind required');
  finite(forwardYaw,'forwardYaw');
  const parsed=inspectLocalGLB(input);
  if(expectedSHA256){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',parsed.buffer)),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==expectedSHA256)throw Error('Source SHA-256 mismatch');}
  await MeshoptDecoder.ready;
  const manager=new THREE.LoadingManager();
  manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('Network URL rejected: '+url);return url;});
  const gltf=await new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).parseAsync(parsed.buffer,'');
  const clips=new Map();for(const c of gltf.animations){if(!c.name||clips.has(c.name)||!(c.duration>0))throw Error('Invalid/duplicate clip');clips.set(c.name,c);}
  let meshes=0,skins=0,bones=0;gltf.scene.traverse(o=>{if(o.isMesh)meshes++;if(o.isSkinnedMesh)skins++;if(o.isBone)bones++;});
  if(!meshes)throw Error('Asset has no geometry');
  if(kind==='actor'){if(!skins||!bones||!['idle','walk','run'].every(k=>clips.has(k)))throw Error('Actor missing skin/idle/walk/run');
    if(!cycleDistance||!(cycleDistance.walk>0)||!(cycleDistance.run>0))throw Error('Authored cycle distance required to prevent skating');}
  return {id,kind,scene:gltf.scene,clips,meshes,skins,bones,cycleDistance,forwardYaw,
    footfalls,attackWindow,source:parsed.json.asset,byteLength:parsed.buffer.byteLength};
}
/** Pre-release CPU measurement. Expensive; not called in per-frame path. */
export function measureEnvelope(asset,samples=8){
  const clone=cloneSkinned(asset.scene), m=new THREE.AnimationMixer(clone);
  const union=new THREE.Box3().makeEmpty();const poseBounds=[];
  const add=()=>{clone.updateMatrixWorld(true);clone.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});const b=new THREE.Box3().setFromObject(clone,true);
    if(b.isEmpty()||![...b.min,...b.max].every(Number.isFinite))throw Error('Invalid pose bounds');union.union(b);return {min:b.min.toArray(),max:b.max.toArray()};};
  if(asset.clips.size){for(const [name,clip] of asset.clips){m.stopAllAction();const c=m.clipAction(clip);c.reset().play();for(let i=0;i<samples;i++){m.setTime(clip.duration*i/samples);poseBounds.push({name,t:clip.duration*i/samples,...add()});}c.stop();}}
  else poseBounds.push({name:'static',t:0,...add()});
  m.stopAllAction();m.uncacheRoot(clone);
  const radius=Math.hypot(Math.max(Math.abs(union.min.x),Math.abs(union.max.x)),Math.max(Math.abs(union.min.z),Math.abs(union.max.z)));
  return {min:union.min.toArray(),max:union.max.toArray(),radius,height:union.max.y-union.min.y,poseBounds,samples:poseBounds.length};
}
function ownWrapper(o,k,wrap){const d=Object.getOwnPropertyDescriptor(o,k);const orig=o[k];if(typeof orig!=='function')throw Error('Host missing '+k);const f=wrap(orig);o[k]=f;return ()=>{if(o[k]!==f)throw Error('Concurrent host modification: '+k);if(d)Object.defineProperty(o,k,d);else delete o[k];};}

/**
 * Visual adapter only. Host retains physics, IDs, combat, materials and brains.
 * No fake attack/footfall/death events. R1 deliberately shows host visual while
 * unsupported action or outside calibrated source playback speed. Not a final
 * combat replacement. At rest preserve the authored skin and bone transforms.
 */
export class OwnerActorVisual {
  constructor(engine,enemy,asset,{envelope,mode='locomotion-preview',minRate=.4,maxRate=2.2,margin=.96,agentLookup,allowZeroAsIdle=false}={}){
    if(!['locomotion-preview','attack-preview'].includes(mode))throw Error('Full combat substitution HOLD: validated attack/impact/death/collision needed');
    if(mode==='attack-preview'){
      if(!asset.clips.has('attack')||!asset.attackWindow||typeof agentLookup!=='function')throw Error('Attack preview requires actual clip/markers and upstream agent');
      const [a,b]=asset.attackWindow;if(!(a>0&&a<b&&b<asset.clips.get('attack').duration))throw Error('Attack markers invalid');
    }
    this.mode=mode;this.agentLookup=agentLookup;this.allowZeroAsIdle=allowZeroAsIdle;
    if(enemy.__metaOwnerVisual)throw Error('Owner visual already attached');
    if(asset.kind!=='actor'||!enemy.root||!enemy.tilt||!enemy.mesh||!enemy.mesh.isMesh)throw Error('Unrecognized host enemy layout');
    if(!(enemy.radius>0)||!(enemy.height>0)||!(enemy.scale>0))throw Error('Missing host physics envelope');
    if(!(envelope?.radius>0)||!(envelope?.height>0)||!Number.isFinite(envelope?.min?.[1]))throw Error('CPU envelope required');
    if(!(margin>0&&margin<=1&&minRate>0&&maxRate>=minRate))throw Error('Invalid fit/time calibration');
    if(typeof enemy.playAnim!=='function')throw Error('Host missing playAnim');
    for(const [name,list] of Object.entries(asset.footfalls||{})){
      if(!asset.clips.has(name)||!Array.isArray(list))throw Error('Invalid source footfall state');
      for(const item of list)if(!(item.phase>=0&&item.phase<1)||!asset.scene.getObjectByName(item.bone))throw Error('Invalid source footfall');
    }
    this.engine=engine;this.enemy=enemy;this.asset=asset;
    this.scale=margin*Math.min(enemy.radius/enemy.scale/envelope.radius,enemy.height/enemy.scale/envelope.height);
    if(!(this.scale>0)||!Number.isFinite(this.scale))throw Error('Invalid visual scale');
    this.originalVisible=enemy.mesh.visible;
    this.holder=new THREE.Group();this.holder.name='meta-owner-visual:'+asset.id;this.holder.rotation.y=asset.forwardYaw;this.holder.scale.setScalar(this.scale);
    this.holder.position.y=-envelope.min[1]*this.scale;
    this.visual=cloneSkinned(asset.scene);this.holder.add(this.visual); enemy.tilt.add(this.holder);
    this.visual.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
    this.mixer=new THREE.AnimationMixer(this.visual);
    this.current=null;this.active=false;this.minRate=minRate;this.maxRate=maxRate;this.status='new';
    this.holder.visible=false;
    this.restoreFootfalls=typeof enemy._footfalls==='function'&&asset.footfalls ? ownWrapper(enemy,'_footfalls',orig=>function(...args){if(!enemy.__metaOwnerVisual?.active)return orig.apply(this,args);}) : null;
    this.restorePlay=ownWrapper(enemy,'playAnim',orig=>function(...args){const result=orig.apply(this,args);enemy.__metaOwnerVisual?.sync();return result;});
    enemy.__metaOwnerVisual=this;
    this.sync();
  }
  _report(reason){if(this.status===reason)return;this.status=reason;this.engine.bus?.post?.('meta:visual-state',{id:this.enemy.id,assetId:this.asset.id,status:reason});}
  sync(){
    const e=this.enemy,a=this.asset;let name=String(e.animState||'idle');
    const speed=Number.isFinite(e.speed)?Math.abs(e.speed):NaN;
    let rate=1, reason='owner:'+name;
    if(!this.originalVisible||e.dead||e.ragdolled||e.removeMe||!e.root.visible)return this.fallback('host:lifecycle');
    if(e.flash>0.02||e.dissolve>0.02)return this.fallback('host:hit-or-dissolve');
    if(this.mode==='attack-preview'){
      const agent=this.agentLookup(e);
      if(agent?.attack&&['windup','strike','recover'].includes(agent.state)){
        if(agent.dead||agent.entity!==e||agent.attack.projectile||agent.attack.summon)return this.fallback('host:unsupported-attack-kind');
        // Explicit preview route, not an attack authority. Only sample the existing source clip.
        const clip=a.clips.get('attack'),[startContact,endContact]=a.attackWindow;
        const t=mapAuthoredAttackTime(agent,{duration:clip.duration,startContact,endContact});
        if(t===null)return this.fallback('host:attack-clock-missing');
        const act=this.mixer.clipAction(clip);
        if(this.current!=='attack'){this.mixer.stopAllAction();act.reset().setLoop(THREE.LoopOnce,1);act.clampWhenFinished=true;act.play();this.current='attack';}
        act.paused=false;act.enabled=true;act.setEffectiveTimeScale(0);act.time=t;this.mixer.update(0);
        this.attackTime=t;this.holder.visible=true;e.mesh.visible=false;this.active=true;this._report('owner:attack:'+agent.state);return true;
      }
    }
    if(this.allowZeroAsIdle&&speed<=1e-5&&['walk','run'].includes(name))name='idle';
    if(!['idle','walk','run'].includes(name))return this.fallback('host:unsupported:'+name);
    if(name!=='idle'){
      const worldScale=this.scale*e.scale, nominal=a.cycleDistance[name]*worldScale/a.clips.get(name).duration;
      rate=speed/nominal;
      if(!Number.isFinite(rate)||rate<this.minRate-1e-9||rate>this.maxRate+1e-9)return this.fallback('host:uncalibrated-speed');
      rate=Math.min(this.maxRate,Math.max(this.minRate,rate));
    } else if(speed>.025)return this.fallback('host:moving-idle');
    if(this.current==='attack'){this.mixer.stopAllAction();this.current=null;}
    if(this.current!==name){const next=this.mixer.clipAction(a.clips.get(name));next.enabled=true;next.reset().play();if(this.current){const old=this.mixer.clipAction(a.clips.get(this.current));old.crossFadeTo(next,.12,false);}this.current=name;}
    this.mixer.clipAction(a.clips.get(name)).setEffectiveTimeScale(rate);
    this.holder.visible=true;e.mesh.visible=false;this.active=true;this._report(reason);return true;
  }
  fallback(reason){this.holder.visible=false;this.enemy.mesh.visible=this.originalVisible;this.active=false;this.current=null;this.mixer.stopAllAction();this._report(reason);return false;}
  update(dt){
    if(!(dt>=0)||!Number.isFinite(dt))throw Error('Bad fixed timestep');this.sync();if(!this.active||this.current==='attack')return;
    const name=this.current,action=this.mixer.clipAction(this.asset.clips.get(name)),duration=action.getClip().duration,before=action.time/duration,inc=dt*action.getEffectiveTimeScale()/duration;
    this.mixer.update(dt);
    // One event per actual authored contact crossing, never a guessed humanoid foot.
    if(this.restoreFootfalls&&this.asset.footfalls[name]&&inc>0){
      this.holder.updateWorldMatrix(true,true);
      for(const item of this.asset.footfalls[name]){
        const phase=item.phase;
        let k=Math.floor(before-phase)+1;
        for(;phase+k<=before+inc+1e-12;k++){
          const bone=this.visual.getObjectByName(item.bone);if(!bone)throw Error('Missing authored foot '+item.bone);
          const p=bone.getWorldPosition(new THREE.Vector3());const floor=this.enemy.groundY??this.enemy.position.y;
          this.engine.bus?.emit?.('impact',{point:{x:p.x,y:floor+.03,z:p.z},normal:{x:0,y:1,z:0},kind:'footfall',magnitude:.2,metaOwner:true,ownerId:this.enemy.id,bone:item.bone});
        }
      }
    }
  }
  dispose(){this.fallback('host:detached');this.restorePlay();this.restoreFootfalls?.();delete this.enemy.__metaOwnerVisual;this.mixer.stopAllAction();this.mixer.uncacheRoot(this.visual);this.holder.removeFromParent();this.enemy.mesh.visible=this.originalVisible;}
}

/** Instrument one actual Bestiary instance, not its prototype or source files. */
export function installBestiaryBridge(engine,bestiary,select){
  const live=new Map(), detach=e=>{const v=live.get(e);if(v){v.dispose();live.delete(e);}};
  const blocked=new WeakSet();
  const attach=e=>{if(!e||live.has(e)||blocked.has(e))return;try{const c=select(e);if(c)live.set(e,new OwnerActorVisual(engine,e,c.asset,c.options));}catch(err){blocked.add(e);engine.bus?.post?.('meta:visual-state',{id:e.id,status:'host:attachment-rejected',reason:String(err.message||err)});}};
  const offs=[];
  offs.push(ownWrapper(bestiary,'spawn',orig=>function(...args){const e=orig.apply(this,args);attach(e);return e;}));
  offs.push(ownWrapper(bestiary,'despawn',orig=>function(e,...args){detach(e);if(e)blocked.delete(e);return orig.call(this,e,...args);}));
  offs.push(ownWrapper(bestiary,'update',orig=>function(dt,...args){const r=orig.call(this,dt,...args);for(const e of this.entities)attach(e);for(const [e,v] of live){if(!this.entities.includes(e))detach(e);else v.update(dt);}return r;}));
  offs.push(ownWrapper(bestiary,'dispose',orig=>function(...args){for(const e of [...live.keys()])detach(e);return orig.apply(this,args);}));
  return {live,syncAfterAI(){for(const v of live.values())if(v.mode==='attack-preview')v.sync();},dispose(){for(const e of [...live.keys()])detach(e);for(const off of offs.reverse())off();}};
}

/** Existing visual scene mount. Decorative-only so no invented collision. */
export function mountOwnerScene(engine,asset,{name=asset.id,position=[0,0,0],yaw=0,scale=1,decorativeOnly=false}={}){
  if(asset.kind!=='scene'||decorativeOnly!==true||!(scale>0))throw Error('Playable scene needs authored navigation/collision. Set decorativeOnly explicitly for visual mount.');
  if(position.length!==3)throw Error('position');position.forEach((x,i)=>finite(x,'position'+i));finite(yaw,'yaw');finite(scale,'scale');
  const root=cloneSkinned(asset.scene);root.name='meta-owner-scene:'+name;root.position.set(...position);root.rotation.y=yaw;root.scale.setScalar(scale);engine.scene.add(root);
  const off=engine.bus?.on?.('scenario',()=>root.removeFromParent());
  return {root,dispose(){off?.();root.removeFromParent();}};
}

/** The real upstream dungeon mask contract. Never infer navigability from mesh.
 * Caller supplies an independently audited, single-level authoritative route mask.
 * Returns an adapter but does NOT overwrite the engine's existing dungeon.
 */
export function authoredDungeonSurface({W,H,cell,originX,originZ,walk,heights,clearance,spawns,sourceSHA256}){
  if(!/^[a-f0-9]{64}$/.test(sourceSHA256||'')||!Number.isInteger(W)||!Number.isInteger(H)||W<2||H<2||W*H>1000000||!(cell>0)||!Number.isFinite(originX)||!Number.isFinite(originZ))throw Error('Bad authored surface metadata');
  const N=W*H;
  if(walk?.length!==N||heights?.length!==N||clearance?.length!==N)throw Error('Surface dimension mismatch');
  const data=Uint8Array.from(walk),h=Float32Array.from(heights),c=Float32Array.from(clearance);
  for(let i=0;i<N;i++){if((walk[i]!==0&&walk[i]!==1)||!Number.isFinite(h[i])||!Number.isFinite(c[i])||c[i]<0||(!data[i]&&c[i]!==0))throw Error('Bad cell '+i);}
  const index=(x,z)=>{const i=Math.floor((x-originX)/cell),j=Math.floor((z-originZ)/cell);return Number.isFinite(i)&&Number.isFinite(j)&&i>=0&&i<W&&j>=0&&j<H?j*W+i:-1;};
  const floor=(x,z)=>{const i=index(x,z);return i<0?0:h[i];},pass=(x,z)=>{const i=index(x,z);return i>=0&&data[i]===1;};
  let min=Infinity,max=-Infinity;for(const v of h){min=Math.min(min,v);max=Math.max(max,v);}
  if(!Number.isFinite(max))throw Error('Height');
  const lists=new Map();for(const [k,pts] of Object.entries(spawns||{})){if(!Array.isArray(pts))throw Error('Bad spawn list');lists.set(k,pts.map(p=>{if(!pass(p.x,p.z)||!Number.isFinite(p.y)||Math.abs(p.y-floor(p.x,p.z))>.01)throw Error('Spawn outside authored surface');return new THREE.Vector3(p.x,p.y,p.z);}));}
  if(!lists.get('player')?.length||!lists.get('enemy')?.length)throw Error('Player and enemy spawns required');
  return {active:true,sourceSHA256,bounds:{minX:originX,maxX:originX+W*cell,minZ:originZ,maxZ:originZ+H*cell,minY:min-1,maxY:max+8},
    navMask:{data,clearance:c,W,cell,originX,originZ},floorHeightAt:floor,heightAt:floor,floorAt:floor,groundAt:floor,isWalkable:pass,isBlocked:(x,z)=>!pass(x,z),clearanceAt:(x,z)=>{const i=index(x,z);return i<0?0:c[i];},
    spawnPoints:k=>(lists.get(k)||[]).map(p=>p.clone())};
}

/** Install on the actual AI instance AFTER upstream update and before combat/render.
 * No collision, damage, path or AI decisions altered. */
export function bindAttackClockAfterAI(ai,bridge){
  return ownWrapper(ai,'update',orig=>function(...args){const r=orig.apply(this,args);bridge.syncAfterAI();return r;});
}
