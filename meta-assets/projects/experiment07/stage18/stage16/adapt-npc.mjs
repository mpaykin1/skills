function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 16 anchor changed: '+a.slice(0,100));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptNpc(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {createWorldNpc} from './stage16/world-npc.mjs';\nimport * as THREE from 'three';");
 s=once(s,"const androidAffect=createWorldAffect();","const androidAffect=createWorldAffect();\n"+HOOKS);
 s=once(s,"androidAffect.reset(run);androidAffectClock=-Infinity;","androidAffect.reset(run);androidNpc.reset(run);androidAffectClock=-Infinity;");
 s=once(s,"androidActors.retire(id,'dead');androidBridge.record","androidActors.retire(id,'dead');androidNpc.disable(id);androidBridge.record");
 s=once(s,"affect:androidAffect.view(),tree:","affect:androidAffect.view(),npc:androidNpc.view(),tree:");
 s=once(s,"value:Object.freeze({affect:androidAffect.view,","value:Object.freeze({npc:androidNpc.view,enableNoncombatNpc:androidEnableNpc,affect:androidAffect.view,");
 s=once(s,"      f.brain.think(f, dt, s);","      if(!androidNpcThink(f,dt,s))f.brain.think(f, dt, s);");
 return s;
}
const HOOKS=[
"const androidNpc=createWorldNpc();",
"const androidNpcCache=new WeakMap();",
"function androidEnableNpc(request){if(request?.noncombat!==true)throw Error('Explicit noncombat authorization required');const a=androidBindRole(request);androidNpc.enable(a);return a;}",
"// Conservative short path only; not a NavMesh or a proof of full physical collision safety.",
"function androidLocalPath(h,x,z,r){const d=Math.hypot(x-h.x,z-h.z);if(d>3.1)return false;const n=Math.max(1,Math.ceil(d/.25));const y0=terrainTop(h.x,h.z);for(let i=0;i<=n;i++){const px=h.x+(x-h.x)*i/n,pz=h.z+(z-h.z)*i/n;if(px<1||pz<1||px>W-1||pz>D-1)return false;const y=terrainTop(px,pz);if(y<=SEA||Math.abs(y-y0)>.6||boxSolid(px-r,y+.05,pz-r,px+r,y+1.4,pz+r))return false;}return true;}",
"function androidNpcThink(f,dt,s){",
" if(!androidNpc.has(androidFoeId(f))||f.treeAtk||f.guard||f.isBoss||f.hold||f.type!=='ash_scav')return false;",
" const identity=androidActors.describe(androidFoeId(f)),h=f.segs[0];if(!identity||identity.status!=='present')return false;",
" if(f.stun>0){f.harmful=false;f.speed=0;f.fireK=0;return true;}",
" let cached=androidNpcCache.get(f);if(!cached||G.play>=cached.next){",
" const emotion=androidAffect.view().actors.find(a=>a.id===identity.run+':'+identity.id)?.affect;",
" const candidates=[{id:'wait',kind:'wait',authorized:true,observed:true,urgency:.1,risk:0,distanceCost:0}];",
" // Retreat represents self-preservation from own injury, not attribution of an attacker.",
" const weak=f.hp/f.maxHp<.45;const base=identity.id*2.399963+Math.floor(G.play/6)*.7;",
" for(let i=0;i<4;i++){const a=base+i*Math.PI/2,x=h.x+Math.cos(a)*2.5,z=h.z+Math.sin(a)*2.5;if(!androidLocalPath(h,x,z,.42))continue;",
" candidates.push({id:'local:'+i,kind:weak?'retreat':'patrol',authorized:true,observed:true,routeValid:true,waypoint:[x,terrainTop(x,z),z],urgency:weak?.85:.35,risk:.15,distanceCost:.3});}",
" const goal=androidNpc.decide({identity,clock:G.play,position:[h.x,h.y,h.z],hp:f.hp,maxHp:f.maxHp,affect:emotion,localCandidates:candidates});",
" cached={goal,next:G.play+.5};androidNpcCache.set(f,cached);}",
" const goal=cached.goal,wp=goal?.waypoint;const move=wp&&Math.hypot(wp[0]-h.x,wp[2]-h.z)>.35&&androidLocalPath(h,wp[0],wp[2],.42);",
" // Existing brain interface: no second integration loop, no transform writes.",
" f.state='wander';f.harmful=false;f.fireK=0;f.speed=move?Math.min(f.def.wander,1.4):0;f.target.set(move?wp[0]:h.x,0,move?wp[2]:h.z);f.turn=2.4;f.ty=Math.max(terrainTop(h.x,h.z),SEA)+f.def.hover;f.yk=2.6;f.arrive=.65;return true;",
"}"
].join('\n');
