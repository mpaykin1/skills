// Stage 7: run-scoped narrative identities without altering original AI, geometry or collision.
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 7 anchor changed: '+a.slice(0,90));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptActors(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {createActorDirectory} from './actor-directory.mjs';\nimport * as THREE from 'three';");
 s=once(s,"const androidVec=v=>[v.x,v.y,v.z];","const androidVec=v=>[v.x,v.y,v.z];\nconst androidActors=createActorDirectory();\nconst androidLiveActors=()=>foes.map(f=>({id:androidFoeId(f),type:f.type,hp:f.hp,state:f.state}));\nconst androidIdentityView=()=>{androidActors.reconcile(androidLiveActors());return androidActors.view();};\nconst androidBindRole=request=>{androidIdentityView();const f=androidLiveActors().find(x=>x.id===request.id);if(!f||f.hp<=0||['rise','dissolve','dead'].includes(f.state))throw Error('Actor not ready');return androidActors.bind(request);};");
 s=once(s,"tree:{phase:TREE.Q.phase,planted:TREE.Q.planted","identities:androidIdentityView(),tree:{phase:TREE.Q.phase,planted:TREE.Q.planted");
 s=once(s,"on('run',()=>androidBridge.record('run',{biome:G.biome,seed:G.seed}));","on('run',()=>{androidActors.beginRun();androidBridge.record('run',{biome:G.biome,seed:G.seed});});");
 s=once(s,"on('spawn',f=>androidBridge.record('spawn',{id:androidFoeId(f),type:f.type}));","on('spawn',f=>{const id=androidFoeId(f);androidActors.register(id,f.type);androidBridge.record('spawn',{id,type:f.type});});");
 s=once(s,"on('kill',f=>androidBridge.record('kill',{id:androidFoeId(f),type:f.type,hp:f.hp}));","on('kill',f=>{const id=androidFoeId(f);androidActors.retire(id,'dead');androidBridge.record('kill',{id,type:f.type,hp:f.hp,identity:androidActors.describe(id)});});");
 s=once(s,"value:Object.freeze({planExperiment:id=>","value:Object.freeze({identities:androidIdentityView,bindRole:androidBindRole,planExperiment:id=>");
 return s;
}
