import assert from 'node:assert/strict';
import * as THREE from 'three';
import {resolveClipContract, makeClipPlayer} from './clip-contract.mjs';
const root=new THREE.Group();const bone=new THREE.Bone();bone.name='Joint';root.add(bone);
const clip=(name,delta)=>new THREE.AnimationClip(name,1,[new THREE.VectorKeyframeTrack('Joint.position',[0,.5,1],[0,0,0,delta,0,0,0,0,0])]);
const clips=[clip('source_A',1),clip('source_B',2)];
const data={schemaVersion:1,characters:{actor:{id:'actor',skeleton:{url:'/assets/actor.glb'},animationSource:{url:'/assets/clips.glb'},animations:[{id:'idle',sourceClipName:'source_A',durationSec:1,loop:'repeat'},{id:'interact',sourceClipName:'source_B',durationSec:1,loop:'once'}],defaults:{defaultAnimationId:'idle',crossFadeSec:.15}}}};
const res=resolveClipContract(data,'actor',root,clips);const p=makeClipPlayer(res,root);let n=0;
for(let i=0;i<30;i++)p.update(1/60);assert(Math.abs(bone.position.x-1)<1e-5);n++;
p.play('interact');for(let i=0;i<30;i++)p.update(1/60);assert(Math.abs(bone.position.x-2)<1e-5);n++;
for(let i=0;i<60;i++)p.update(1/60);assert(!p.actions.get('interact').isRunning());n++;
const duplicate=new THREE.Bone();duplicate.name='Joint';root.add(duplicate);assert.throws(()=>resolveClipContract(data,'actor',root,clips));n++;root.remove(duplicate);
assert.throws(()=>resolveClipContract(data,'actor',new THREE.Group(),clips));n++;
for(const f of [d=>d.characters.actor.animations[0].sourceClipName='missing',d=>d.characters.actor.defaults.crossFadeSec=Infinity,d=>d.characters.actor.animations[0].durationSec=2,d=>d.characters.actor.skeleton.url='/assets/../../escape.glb',d=>d.characters.actor.animations[0].id='interact',d=>d.characters.actor.defaults.defaultAnimationId='absent']){const d=structuredClone(data);f(d);assert.throws(()=>resolveClipContract(d,'actor',root,clips));n++;}
p.dispose();console.log(JSON.stringify({checks:n,three:THREE.REVISION,scope:'synthetic public fixture'},null,2));
