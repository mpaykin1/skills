// Original META implementation of contract-first clip selection.
// Reference: chongdashu/threejs-capacitor-ios-game, README explicitly MIT.
// Resolve and validate the whole contract before mutating the animation mixer.
import * as THREE from 'three';
const ID=/^[a-z][a-z0-9_-]{0,63}$/;
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
function fail(message){throw new Error('META clip contract: '+message);}
export function validateAssetPath(path){
 if(typeof path!=='string'||!/^\/assets\/[A-Za-z0-9_./-]+\.glb$/.test(path)||path.split('/').some((s,i)=>i>0&&(!s||s==='.'||s==='..')))fail('nonlocal or malformed GLB path');
 return path;
}
export function resolveClipContract(index,characterId,root,clips){
 if(index?.schemaVersion!==1||!ID.test(characterId)||!Object.hasOwn(index.characters??{},characterId))fail('unknown schema or character');
 if(!root?.isObject3D||!Array.isArray(clips)||!clips.length)fail('missing source root/clips');
 const entry=index.characters[characterId];if(entry.id!==characterId)fail('character id mismatch');
 validateAssetPath(entry.skeleton?.url);validateAssetPath(entry.animationSource?.url);
 if(!Array.isArray(entry.animations)||!entry.animations.length)fail('empty actions');
 if(!finite(entry.defaults?.crossFadeSec,0,2))fail('invalid crossfade');
 const available=new Map(),ids=new Set(),used=new Set(),resolved=[],nodeCounts=new Map();
 root.traverse(n=>{if(n.name)nodeCounts.set(n.name,(nodeCounts.get(n.name)??0)+1);});
 for(const c of clips){
  if(typeof c.name!=='string'||!c.name||available.has(c.name))fail('ambiguous source clip name');
  available.set(c.name,c);
 }
 for(const a of entry.animations){
  if(typeof a.id!=='string'||!ID.test(a.id)||ids.has(a.id))fail('invalid or duplicate action id');
  ids.add(a.id);
  const clip=available.get(a.sourceClipName);
  if(!clip||used.has(a.sourceClipName))fail('missing or reused source clip');
  used.add(a.sourceClipName);
  if(!finite(a.durationSec,1e-4,3600)||!finite(clip.duration,1e-4,3600)||Math.abs(a.durationSec-clip.duration)>Math.max(.005,clip.duration*.001))fail('duration mismatch');
  if(!['once','repeat'].includes(a.loop))fail('loop mode');
  if(!clip.tracks.length)fail('empty clip');
  for(const t of clip.tracks){
   const name=THREE.PropertyBinding.parseTrackName(t.name);
   const node=THREE.PropertyBinding.findNode(root,name.nodeName);
   if(!node||(nodeCounts.get(name.nodeName)??0)>1||name.objectName||name.propertyIndex!==undefined||!['position','quaternion','scale','morphTargetInfluences'].includes(name.propertyName)||!(name.propertyName in node))fail('unresolved/unsupported target '+t.name);
  }
  resolved.push({id:a.id,clip,loop:a.loop});
 }
 if(!ids.has(entry.defaults.defaultAnimationId))fail('unknown default');
 return {resolved,defaultId:entry.defaults.defaultAnimationId,fade:entry.defaults.crossFadeSec};
}
export function makeClipPlayer({resolved,defaultId,fade},root){
 const mixer=new THREE.AnimationMixer(root), actions=new Map();
 for(const a of resolved){
  const action=mixer.clipAction(a.clip);action.setLoop(a.loop==='once'?THREE.LoopOnce:THREE.LoopRepeat,a.loop==='once'?1:Infinity);action.clampWhenFinished=a.loop==='once';actions.set(a.id,action);
 }
 let current=null;
 function play(id){
  const next=actions.get(id);if(!next)fail('unknown action');
  if(next===current&&next.isRunning())return false;
  if(current&&current!==next){current.fadeOut(fade);}
  next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  if(current&&current!==next&&fade>0)next.fadeIn(fade);
  if(current&&current!==next&&fade===0)current.stop();
  current=next;return true;
 }
 play(defaultId);
 return {mixer,actions,play,update(dt){if(!finite(dt,0,1))fail('bad delta');mixer.update(dt);},dispose(){mixer.stopAllAction();mixer.uncacheRoot(root);}};
}
