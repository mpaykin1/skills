// Build-time adaptation only: original file stays immutable.
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Source anchor changed: '+a.slice(0,90));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptSource(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {createWorldBridge} from './world-bridge.mjs';\nimport {planExperiment} from './scene-resolver.mjs';\nimport * as THREE from 'three';");
 s=once(s,'"three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"','"three": "./vendor/three/build/three.module.js"');
 s=once(s,'"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"','"three/addons/": "./vendor/three/examples/jsm/"');
 s=once(s,"    Q.stage++; Q.pts = 0;","    Q.stage++; Q.pts = 0;\n    androidBridge.record('tree:stage',{stage:Q.stage});");
 s=once(s,"        Q.planted = true; Q.phase = 'can'; Q.stage = 0; Q.pts = 0; Q.thirst = 1;","        Q.planted = true; Q.phase = 'can'; Q.stage = 0; Q.pts = 0; Q.thirst = 1;\n        androidBridge.record('tree:plant',{stage:Q.stage,planted:Q.planted,gameClock:G.play});");
 s=once(s,"          Q.thirst = Math.min(1, Q.thirst + 0.3); grow(good ? 3 : 1.5);","          Q.thirst = Math.min(1, Q.thirst + 0.3); grow(good ? 3 : 1.5);\n          androidBridge.record('tree:water',{stage:Q.stage,water:Q.water,thirst:Q.thirst,pts:Q.pts,gameClock:G.play});");
 return once(s,"const hot = window.claude?.hot;",HOOKS+"\nconst hot = window.claude?.hot;");
}
const HOOKS = [
"// Android integration boundary: original simulation remains sole authority.",
"let androidFoeSerial=0; const androidFoeIds=new WeakMap();",
"const androidFoeId=f=>{if(!androidFoeIds.has(f))androidFoeIds.set(f,++androidFoeSerial);return androidFoeIds.get(f);};",
"const androidVec=v=>[v.x,v.y,v.z];",
"const androidBridge=createWorldBridge(()=>({state:G.state,biome:G.biome,seed:G.seed,clock:G.play,cinematic:TREE.on,player:{hp:player.hp,maxHp:player.maxHp,position:androidVec(player.pos),weapon:combat.cur,arsenal:[...combat.arsenal]},tree:{phase:TREE.Q.phase,planted:TREE.Q.planted,stage:TREE.Q.stage,water:TREE.Q.water,thirst:TREE.Q.thirst,pts:TREE.Q.pts},structures:(world?.structures??[]).map((st,i)=>({id:i,model:st.id??null,kind:st.kind??null,position:[st.x,st.y,st.z]})),foes:foes.map(f=>({id:androidFoeId(f),type:f.type,hp:f.hp,state:f.state,position:androidVec(f.segs[0])}))}));",
"on('run',()=>androidBridge.record('run',{biome:G.biome,seed:G.seed}));",
"on('spawn',f=>androidBridge.record('spawn',{id:androidFoeId(f),type:f.type}));",
"on('kill',f=>androidBridge.record('kill',{id:androidFoeId(f),type:f.type,hp:f.hp}));",
"on('hurt',amount=>androidBridge.record('hurt',{amount,hp:player.hp}));",
"on('loot',w=>{androidBridge.record('loot',{equipped:combat.cur,arsenal:[...combat.arsenal]});androidBridge.record('weapon:pickup',{weapon:w.id,gameClock:G.play,origin:'player_loot'});});",
"on('win',()=>androidBridge.record('win')); on('die',()=>androidBridge.record('die'));",
"Object.defineProperty(window,'__androidWorld',{value:Object.freeze({planExperiment:id=>planExperiment(id,androidBridge.snapshot()),snapshot:androidBridge.snapshot,since:androidBridge.since,view:androidBridge.view,attach:androidBridge.attach,detach:androidBridge.detach}),configurable:false});"
].join('\n');
