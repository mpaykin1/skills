export function createApparitions(THREE,{scene,cloneRig,assets,canOccupy,seed=1}){
 if(!assets?.length||!cloneRig||!canOccupy)throw new Error('Approved rigs, clips and collision adapter required');
 let state=seed>>>0;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const live=new Set();
 function remove(a){a.mixer.stopAllAction();a.mixer.uncacheRoot(a.root);scene.remove(a.root);for(const m of a.materials)m.dispose();live.delete(a);}
 return {spawn(position,{duration=5}={}){
 if(!canOccupy(position))return null;
 const asset=assets[Math.floor(random()*assets.length)];if(!asset.clips?.length)return null;
 const root=cloneRig(asset.scene),materials=[];
 root.position.copy(position);root.traverse(o=>{if(o.isMesh){const clone=m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;materials.push(c);return c;};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);}});
 const mixer=new THREE.AnimationMixer(root),clip=asset.clips[Math.floor(random()*asset.clips.length)];
 const action=mixer.clipAction(clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const a={root,mixer,materials,age:0,duration:Math.max(1,duration,clip.duration)};scene.add(root);live.add(a);return root;
 },update(dt){dt=Math.max(0,Math.min(.1,dt));for(const a of live){a.age+=dt;a.mixer.update(dt);const alpha=Math.min(1,a.age/.45,Math.max(0,(a.duration-a.age)/.65));for(const m of a.materials)m.opacity=alpha*.8;if(a.age>=a.duration)remove(a);}},dispose(){for(const a of live)remove(a);}};
}
