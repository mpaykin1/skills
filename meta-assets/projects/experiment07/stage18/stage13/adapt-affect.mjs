// Stage 13: observe run-scoped character health from the existing world loop.
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 13 anchor changed: '+a.slice(0,100));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptAffect(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {createWorldAffect} from './stage13/world-affect.mjs';\nimport * as THREE from 'three';");
 s=once(s,"const androidActors=createActorDirectory();","const androidActors=createActorDirectory();\nconst androidAffect=createWorldAffect();\nlet androidAffectClock=-Infinity;\nfunction androidUpdateAffect(){\n if(G.state!=='play'||TREE.on||G.play-androidAffectClock<.25)return;\n androidAffectClock=G.play;\n const directory=androidIdentityView(), live=new Map(foes.map(f=>[androidFoeId(f),f]));\n const actors=directory.actors.filter(a=>a.role).map(a=>{const f=live.get(a.id);return {...a,hp:f?.hp,maxHp:f?.maxHp};});\n androidAffect.update({run:directory.run,clock:G.play,actors,playing:true});\n}");
 s=once(s,"on('run',()=>{androidActors.beginRun();androidBridge.record('run',{biome:G.biome,seed:G.seed});});","on('run',()=>{const run=androidActors.beginRun();androidAffect.reset(run);androidAffectClock=-Infinity;androidBridge.record('run',{biome:G.biome,seed:G.seed});});");
 s=once(s,"identities:androidIdentityView(),tree:","identities:androidIdentityView(),affect:androidAffect.view(),tree:");
 s=once(s,"value:Object.freeze({identities:androidIdentityView,bindRole:","value:Object.freeze({affect:androidAffect.view,identities:androidIdentityView,bindRole:");
 s=once(s,"  TREE.update(raw);","  TREE.update(raw);\n  androidUpdateAffect();");
 return s;
}
