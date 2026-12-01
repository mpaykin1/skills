function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 17 anchor changed: '+a.slice(0,110));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptCombat(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {combatSource,mergeDamageSource,healthObservation} from './stage17/combat-evidence.mjs';\nimport * as THREE from 'three';");
 s=once(s,"const androidNpc=createWorldNpc();","const androidNpc=createWorldNpc();\n"+HOOKS);
 s=once(s,"function hurt(n, fx, fz) {","function hurt(n, fx, fz, evidenceSource=null) {");
 s=once(s,"  player.hp = Math.max(0, player.hp - n); G.hits++;","  const before=player.hp;\n  player.hp = Math.max(0, player.hp - n); G.hits++;\n  androidHealth('player',before,player.hp,evidenceSource,'hit');");
 s=once(s,"  let dmg = amount, kind = '';","  const before=f.hp;\n  const source=o.silent?combatSource('debug'):o.evidenceSource??combatSource('unknown');\n  let dmg = amount, kind = '';");
 s=once(s,"if (o.burn) { f.burn = Math.max(f.burn, o.burn.t);","if (o.burn) { f.androidBurnSource=mergeDamageSource(f.androidBurnSource,source,f.burn>0); f.burn = Math.max(f.burn, o.burn.t);");
 s=once(s,"  if (f.hp <= 0) killFoe(f);\n  return true;","  if (f.hp <= 0) killFoe(f);\n  androidHealth('npc:'+androidFoeId(f),before,Math.max(0,f.hp),source,o.dot?'burn':'hit');\n  return true;");
 s=once(s,"{ dot: 'burn', at: head }","{ dot: 'burn', at: head, evidenceSource:f.androidBurnSource??combatSource('unknown') }");
 s=once(s,"if (hurt(def.dmg, sg.x, sg.z) && f.brain.onHurtHero)","if (hurt(def.dmg, sg.x, sg.z,androidNpcSource(f)) && f.brain.onHurtHero)");
 s=once(s,"{ at: th, kb: 1.5 }","{ at: th, kb: 1.5, evidenceSource:androidNpcSource(f) }");
 // Explicit, verified player attack call sites, never infer ownership from a weapon alone.
 for(const a of ["burn: w.burn, leech: w.leech, at: s, w }","stun: w.stun, at: h, w }","{ kb: w.fin.kb, at: s, w }","{ kb: w.kb, at: s, w }","{ kb: p.kb, freeze: p.w.freeze, at: s, w: p.w }","{ kb: 1.5, stun: w.stun, shock: true, at: h, w }","{ kb: 0.4, quiet: true, at: s, w }"]){
  const owner=a.includes('w: p.w')?"p.androidSource??combatSource('unknown')":"androidPlayerSource(w)";
  s=once(s,a,a.slice(0,-1)+", evidenceSource:"+owner+" }");
 }
 s=once(s,"w, kind: w.proj, team: 0, pos:","w, kind: w.proj, team: 0, androidSource:androidPlayerSource(w), pos:");
 s=once(s,"function spawnOrb(pos, vx, vy, vz) {","function spawnOrb(pos, vx, vy, vz, owner=null) {");
 s=once(s,"w: null, kind: 'orb', team: 1, pos: pos.clone(),","w: null, kind: 'orb', team: 1, androidSource:owner?androidNpcSource(owner):combatSource('unknown'), pos: pos.clone(),");
 s=once(s,"spawnOrb(h, Math.cos(a) * 7, dy / d * 7, Math.sin(a) * 7);","spawnOrb(h, Math.cos(a) * 7, dy / d * 7, Math.sin(a) * 7,f);");
 s=once(s,"spawnOrb(tmpE.set(h.x, gy + 1.0, h.z), Math.cos(a) * 5.5, 0, Math.sin(a) * 5.5);","spawnOrb(tmpE.set(h.x, gy + 1.0, h.z), Math.cos(a) * 5.5, 0, Math.sin(a) * 5.5,f);");
 s=once(s,"w: null, kind: 'orb', team: 1, pos: new THREE.Vector3(h.x, oy, h.z),","w: null, kind: 'orb', team: 1, androidSource:androidNpcSource(f), pos: new THREE.Vector3(h.x, oy, h.z),");
 s=once(s,"hurt(1, p.pos.x, p.pos.z); orbBurst(p.pos);","hurt(1, p.pos.x, p.pos.z,p.androidSource??combatSource('unknown')); orbBurst(p.pos);");
 s=s.replaceAll("explode(p.pos, p.w);","explode(p.pos, p.w,p.androidSource??combatSource('unknown'));");
 s=once(s,"function explode(pos, w) {","function explode(pos, w, evidenceSource=null) {");
 s=once(s,"burn: { dps: 4, t: 1.5 }, at: h, w }","burn: { dps: 4, t: 1.5 }, at: h, w, evidenceSource:evidenceSource??combatSource('unknown') }");
 s=once(s,"{ kb: 4, stun: 0.8, shock: true, at: h }","{ kb: 4, stun: 0.8, shock: true, at: h, evidenceSource:combatSource('environment') }");
 s=once(s,"function breakOrb(o) {\n  o.dead = true;","function breakOrb(o,interceptor=null) {\n  if(!o.dead&&interceptor)androidBridge.record('combat:intercept',{actor:interceptor,threat:androidProjectileId(o),source:o.androidSource??combatSource('unknown'),gameClock:G.play});\n  o.dead = true;");
 s=once(s,"    breakOrb(o);\n    G.hitstop","    breakOrb(o,androidPlayerSource(a.w));\n    G.hitstop");
 s=once(s,"      breakOrb(o);\n      if (p.pierce","      breakOrb(o,p.androidSource??combatSource('unknown'));\n      if (p.pierce");
 s=once(s,"  combat.cur = id; combat.atk = null;","  const previousWeapon=combat.cur;\n  combat.cur = id; androidBridge.record('combat:equip',{weapon:id,previous:previousWeapon,gameClock:G.play}); combat.atk = null;");
 s=once(s,"    combat.arsenal.push(id); const w = WEAPONS[id];","    combat.arsenal.push(id); androidBridge.record('combat:acquire',{weapon:id,origin:'trophy',gameClock:G.play}); const w = WEAPONS[id];");
 return s;
}
const HOOKS=[
"const androidPlayerSource=w=>combatSource('player','player',w?.id??null);",
"const androidNpcSource=f=>combatSource('npc','npc:'+androidFoeId(f),null);",
"let androidProjectileSerial=0;const androidProjectileIds=new WeakMap();",
"function androidProjectileId(p){if(!androidProjectileIds.has(p))androidProjectileIds.set(p,'projectile:'+ ++androidProjectileSerial);return androidProjectileIds.get(p);}",
"function androidHealth(targetId,before,after,source,mechanism){const fact=healthObservation({targetId,before,after,source,clock:G.play,mechanism});if(fact)androidBridge.record('combat:health',fact);}"
].join('\n');
