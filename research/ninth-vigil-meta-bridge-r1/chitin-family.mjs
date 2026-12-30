/** Opt-in runtime-owned species registry. Matches pinned Ninth Vigil API only.
 * No ordinary hound selection/replacement, no upstream file edits.
 */
import {installBestiaryBridge,bindAttackClockAfterAI} from './owner-bridge.mjs';
const finitePositive=(n)=>Number.isFinite(n)&&n>0;
const capXZ=(o,x,z,cap)=>{
  let X=o[x],Z=o[z];if(!Number.isFinite(X)||!Number.isFinite(Z)){o[x]=0;o[z]=0;return;}
  const len=Math.hypot(X,Z);if(len>cap){o[x]=X*cap/len;o[z]=Z*cap/len;}
};

export function fitWorldGait(enemy,asset,envelope,{margin=.96,rateCap=1}={}){
  if(![enemy.radius,enemy.height,enemy.scale,envelope.radius,envelope.height,asset.cycleDistance.walk,asset.cycleDistance.run,margin,rateCap].every(finitePositive)||margin>1||rateCap>2.2||rateCap<.4)throw Error('Bad family calibration');
  const localScale=margin*Math.min(enemy.radius/enemy.scale/envelope.radius,enemy.height/enemy.scale/envelope.height),worldScale=localScale*enemy.scale;
  const walk=asset.cycleDistance.walk*worldScale/asset.clips.get('walk').duration;
  const run=asset.cycleDistance.run*worldScale/asset.clips.get('run').duration;
  return {localScale,worldScale,walk,run,walkCap:walk*rateCap,runCap:run*rateCap,rateCap};
}

/** Inject explicitly from the pinned upstream modules' live exported tables.
 * Collision / hp / mass / damage inherit fallback hound; per-family own speed
 * profile and zero external lunge (the owner source attack is locally planted).
 * Fallback host remains available for unsupported actions; full combat release
 * still requires separately measured owner contact reach and death mapping.
 */
export function installChitinFamilies({engine,bestiary,ai,SPECIES,ARCHETYPES,families}){
  if(!engine||!bestiary||!ai||!SPECIES?.hellhound||!ARCHETYPES?.scavenger||!Array.isArray(families)||!families.length)throw Error('Pinned engine seams are required');
  if(typeof ai._integrate!=='function'||typeof ai.update!=='function')throw Error('Unknown upstream AI integration seam');
  const definitions=new Map(),entries=new Map(),calibrated=new WeakMap();
  for(const f of families){
    if(!/^meta-chitin-[46]-[a-z0-9-]+$/.test(f.id)||SPECIES[f.id]||entries.has(f.id)||!f.asset?.clips?.has('attack')||!f.envelope?.radius||!f.envelope?.height)throw Error('Explicit unique R2 family required');
    const cfg={...f,rateCap:f.rateCap??1,margin:f.margin??.96};
    if(!(cfg.rateCap>=.4&&cfg.rateCap<=2.2&&cfg.margin>0&&cfg.margin<=1))throw Error('Unsafe family speed/fit');
    entries.set(f.id,cfg);
  }
  const base=SPECIES.hellhound,baseArch=ARCHETYPES[base.ai];
  for(const [id,f] of entries){
    // New key only. SPECIES_LIST and upstream random packs untouched.
    const def={...base,id,label:f.label||id,hint:{...base.hint},slotMat:{...base.slotMat},jitter:{...base.jitter}};
    SPECIES[id]=def;definitions.set(id,def);
  }
  const bridge=installBestiaryBridge(engine,bestiary,e=>{
    const f=entries.get(e.species);if(!f)return null;
    const g=fitWorldGait(e,f.asset,f.envelope,f);calibrated.set(e,g);
    // Reset rebuilds e.aiHint on every pooled spawn; recalculate using actual instance scale.
    e.aiHint={...e.aiHint,speed:g.runCap,attacks:baseArch.attacks.map(a=>({...a,lunge:0}))};
    e.moveSpeed=g.runCap;e.metaOwnerFamily=e.species;
    return {asset:f.asset,options:{envelope:f.envelope,mode:'attack-preview',agentLookup:x=>ai.byEntity.get(x),minRate:.02,maxRate:g.rateCap,allowZeroAsIdle:true,margin:f.margin}};
  });
  // AFTER the upstream brain/steering, BEFORE actual velocity integration.
  // Do not mutate the shared archetype or normal host at all.
  const originalIntegrate=ai._integrate, own=Object.getOwnPropertyDescriptor(ai,'_integrate');
  const wrapped=function(agent,dt){
    const g=calibrated.get(agent?.entity);if(!g)return originalIntegrate.call(this,agent,dt);
    if(!Number.isFinite(dt)||dt<0)throw Error('Invalid calibrated integration dt');
    const attack=['windup','strike','recover'].includes(agent.state);
    agent.maxSpeed=g.runCap;
    let cap=attack?0:agent.anim==='walk'?g.walkCap:agent.anim==='run'?g.runCap:0;
    capXZ(agent,'vx','vz',cap);capXZ(agent,'pvx','pvz',cap);
    // If an uncalibrated animation state requests motion, stop external movement
    // rather than inventing root motion. A normal upstream actor bypasses this.
    const ret=originalIntegrate.call(this,agent,dt);
    if(!Number.isFinite(agent.speed)||agent.speed>cap+1e-8)throw Error('Calibrated owner speed invariant failed');
    return ret;
  };
  ai._integrate=wrapped;
  const offAfterAI=bindAttackClockAfterAI(ai,bridge);
  return {
    live:bridge.live,calibration:e=>calibrated.get(e),
    spawn(id,position,opts={}){if(!entries.has(id))throw Error('Unregistered family');return bestiary.spawn(id,position,opts);},
    dispose(){
      // This is an explicit family shutdown, not a mutation of ordinary hounds.
      for(const e of [...bestiary.entities])if(entries.has(e.species))bestiary.despawn(e,true);
      for(const id of entries.keys()){
        const pool=bestiary._pool.get(id)||[];for(const e of pool)e.destroy();bestiary._pool.delete(id);
        const baked=bestiary._compiled.get(id);baked?.geometry?.dispose();bestiary._compiled.delete(id);
      }
      offAfterAI();if(ai._integrate!==wrapped)throw Error('Concurrent AI integration edit');if(own)Object.defineProperty(ai,'_integrate',own);else delete ai._integrate;
      bridge.dispose();
      for(const [id,def] of definitions){if(SPECIES[id]!==def)throw Error('Concurrent species edit '+id);delete SPECIES[id];}
    }
  };
}
