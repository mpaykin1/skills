// Original META improvement of R2's action metadata contract.
// General reference only: chongdashu/threejs-capacitor-ios-game pinned f9f75c244f75516db7bd823dee7321a0881e546a.
// No upstream project code, assets or media copied. Three.js normal full-pose blending only.
import * as THREE from 'three';
export { resolveClipContract, validateAssetPath } from './clip-contract.mjs';
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const fail=m=>{throw new Error('META interrupt contract: '+m)};
const directionOK=d=>d===1||d===-1;
export function makeInterruptPlayer(contract,root,{maxSlots=8}={}){
 if(!root?.isObject3D||!Number.isInteger(maxSlots)||maxSlots<2||maxSlots>32||
    !Array.isArray(contract?.resolved)||!contract.resolved.length||!finite(contract.fade,0,2))fail('invalid player input');
 // Strict full-pose contract: global weight conservation is not per-property
 // conservation for partial/additive tracks. Reject those until independently verified.
 const defs=new Map(),nodeCounts=new Map();root.traverse(n=>{if(n.name)nodeCounts.set(n.name,(nodeCounts.get(n.name)??0)+1)});let bindingSignature=null;
 for(const d of contract.resolved){
  if(!d?.clip?.isAnimationClip && !(d?.clip instanceof THREE.AnimationClip))fail('invalid source clip');
  if(typeof d.id!=='string'||defs.has(d.id)||!['once','repeat'].includes(d.loop)||!finite(d.clip.duration,1e-4,3600)||
     d.clip.blendMode!==THREE.NormalAnimationBlendMode)fail('invalid/duplicate action or additive clip');
  const seen=new Set(),sig=[];
  for(const track of d.clip.tracks){
   if(seen.has(track.name)||!track.validate())fail('duplicate or invalid source track');seen.add(track.name);
   const name=THREE.PropertyBinding.parseTrackName(track.name),node=THREE.PropertyBinding.findNode(root,name.nodeName);
   if(!node||(nodeCounts.get(name.nodeName)??0)>1||name.objectName||name.propertyIndex!==undefined||!['position','quaternion','scale','morphTargetInfluences'].includes(name.propertyName)||!(name.propertyName in node))fail('unresolved/unsupported source target');
   sig.push([track.name,track.ValueTypeName,track.getValueSize()]);
  }
  if(!sig.length)fail('empty clip');
  const s=JSON.stringify(sig.sort((a,b)=>a[0].localeCompare(b[0])));
  if(bindingSignature!==null&&s!==bindingSignature)fail('partial or incompatible binding coverage');bindingSignature=s;defs.set(d.id,d);
 }
 if(!defs.has(contract.defaultId))fail('missing default');
 const mixer=new THREE.AnimationMixer(root),slots=new Map();let serial=0,target=null,transition=null,disposed=false;
 function live(){if(disposed)fail('disposed player')}
 function weight(s,w){if(!finite(w,0,1))fail('internal weight');s.weight=w;s.action.setEffectiveWeight(w);}
 function makeSlot(d,dir){
  if(slots.size>=maxSlots)fail('transient slot capacity; request rejected before mixer mutation');
  // Fresh clip identity permits simultaneous replay of the same authored clip.
  // Track arrays, times, samples and source duration are shared, never modified.
  const wrap=new THREE.AnimationClip(d.clip.name,d.clip.duration,d.clip.tracks,d.clip.blendMode);
  const action=mixer.clipAction(wrap);action.setLoop(d.loop==='once'?THREE.LoopOnce:THREE.LoopRepeat,d.loop==='once'?1:Infinity);
  action.clampWhenFinished=d.loop==='once';action.reset();action.time=dir===1?0:d.clip.duration;
  action.setEffectiveTimeScale(dir);action.setEffectiveWeight(0);action.play();
  const s={serial:++serial,id:d.id,source:d.clip,wrap,action,dir,weight:0};slots.set(s.serial,s);return s;
 }
 function retire(s){s.action.stop();mixer.uncacheAction(s.wrap,root);slots.delete(s.serial)}
 function compact(){for(const s of [...slots.values()])if(s!==target&&s.weight===0)retire(s)}
 function setDirection(s,dir){s.dir=dir;s.action.paused=false;s.action.enabled=true;s.action.setEffectiveTimeScale(dir);}
 function snapshot(){const a=[...slots.values()];const sum=a.reduce((n,s)=>n+s.weight,0);if(!Number.isFinite(sum)||Math.abs(sum-1)>1e-12)fail('inconsistent current mixture');return new Map(a.map(s=>[s.serial,s.weight]))}
 function cut(s){
  transition=null;target=s;for(const q of slots.values())weight(q,q===s?1:0);compact();
 }
 function begin(s,sec){
  if(sec===0){cut(s);return}
  const start=snapshot();target=s;transition={start,elapsed:0,duration:sec};compact();
 }
 function play(id,options={}){
  live();const d=defs.get(id);if(!d)fail('unknown action');
  if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(k=>!['direction','retrigger','fadeSec'].includes(k)))fail('invalid play options');
  const explicit=Object.hasOwn(options,'direction'),dir=explicit?options.direction:1,again=options.retrigger??false,sec=options.fadeSec??contract.fade;
  if(!directionOK(dir)||typeof again!=='boolean'||!finite(sec,0,2))fail('invalid direction/retrigger/fade');
  if(target?.id===id&&!again){
   if(explicit&&target.dir!==dir){setDirection(target,dir);return true}
   if(target.action.isRunning())return false;
  }
  // Re-enter a still-contributing action at its actual current time, not at a
  // reset phase. Explicit replay, or replay of a finished once action, instead
  // allocates a second slot whose initial weight is zero, keeping the old pose.
  let s=null;
  if(!again&&target?.id!==id){
   const active=[...slots.values()].filter(q=>q.id===id&&q.weight>0&&
        (q.action.isRunning()||(explicit&&q.dir!==dir))).sort((a,b)=>b.weight-a.weight||b.serial-a.serial);
   s=active[0]??null;
  }
  if(s){if(explicit&&s.dir!==dir)setDirection(s,dir)}
  else s=makeSlot(d,dir);
  begin(s,sec);return true;
 }
 function reverse(){
  live();if(!target)fail('missing target');setDirection(target,-target.dir);return true;
 }
 function setBlend(u){
  let total=0;for(const s of slots.values())if(s!==target){let w=(transition.start.get(s.serial)??0)*(1-u);weight(s,w);total+=w}
  if(total>1&&total<=1+1e-12){for(const s of slots.values())if(s!==target)weight(s,s.weight/total);total=1}
  weight(target,1-total);
 }
 function update(dt){
  live();if(!finite(dt,0,1))fail('bad delta');
  if(!transition){mixer.update(dt);return}
  if(dt===0){mixer.update(0);return}
  // Evaluate exact target weight at each interval boundary. If dt crosses
  // fade completion, retired actions advance only to the completion instant.
  const left=Math.max(0,transition.duration-transition.elapsed),step=Math.min(dt,left);
  transition.elapsed+=step;const complete=transition.elapsed>=transition.duration-1e-12;
  setBlend(complete?1:transition.elapsed/transition.duration);mixer.update(step);
  if(complete){transition=null;compact();if(dt>step)mixer.update(dt-step)}
 }
 const s=makeSlot(defs.get(contract.defaultId),1);cut(s);
 function inspect(){return {targetId:target?.id??null,targetSerial:target?.serial??null,fade:transition?{elapsed:transition.elapsed,duration:transition.duration}:null,slots:[...slots.values()].map(s=>({serial:s.serial,id:s.id,direction:s.dir,weight:s.weight,effectiveWeight:s.action.getEffectiveWeight(),time:s.action.time,duration:s.source.duration,paused:s.action.paused,running:s.action.isRunning(),sourceTrackCount:s.source.tracks.length,tracksShared:s.wrap.tracks===s.source.tracks}))}}
 function getAction(id){return [...slots.values()].filter(s=>s.id===id).sort((a,b)=>b.serial-a.serial)[0]?.action??null}
 return {mixer,play,reverse,update,inspect,getAction,dispose(){if(disposed)return;for(const q of [...slots.values()])retire(q);mixer.stopAllAction();mixer.uncacheRoot(root);transition=null;target=null;disposed=true}};
}
