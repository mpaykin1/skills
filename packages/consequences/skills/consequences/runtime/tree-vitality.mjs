/**
 * Deterministic tree vitality for Consequences.
 * The canonical event ledger is authoritative. Rain refills the reserve; it does
 * not irrigate roots. Animation time and menu visits never advance this state.
 */
export const TREE_WATER_COST=2;
export const TREE_DROUGHT_STEP=34;
export const TREE_WATER_GAIN=50;
const clamp=v=>Math.max(0,Math.min(100,Number.isFinite(v)?Math.round(v):100));
const DEFAULT_IDS=Object.freeze({drought:'tree_dry',irrigate:'tree_water'});

/** A future tree gets its own persistent target ID and distinct authored action IDs. */
export function makeTreeEffects(treeId='tree',ids=DEFAULT_IDS){
 if(typeof treeId!=='string'||!treeId||typeof ids?.drought!=='string'||!ids.drought||
    typeof ids?.irrigate!=='string'||!ids.irrigate||ids.drought===ids.irrigate)throw new TypeError('Tree and distinct action IDs required');
 return Object.freeze({
  [ids.drought]:Object.freeze({treeId,kind:'drought',step:TREE_DROUGHT_STEP,waterCost:0}),
  [ids.irrigate]:Object.freeze({treeId,kind:'irrigate',step:TREE_WATER_GAIN,waterCost:TREE_WATER_COST})
 });
}
export const TREE_EFFECTS=makeTreeEffects();

export function vitalityFromMoisture(value){
 const moisture=clamp(value),t=Math.min(1,moisture/84);
 return {moisture,dry:(100-moisture)/100,canopy:t*t*(3-2*t),
  stage:moisture>=84?'lush':moisture>=50?'thirsty':moisture>=12?'dry':'bare'};
}

/** Pure one-step preview. A watering below the actual budget is inert. */
export function transitionTreeVitality(moisture,effect,waterBefore=0){
 const m=clamp(moisture);
 if(!effect||!Number.isSafeInteger(effect.step)||effect.step<=0)return vitalityFromMoisture(m);
 if(effect.kind==='drought'&&effect.waterCost===0)return vitalityFromMoisture(m-effect.step);
 if(effect.kind==='irrigate'&&Number.isSafeInteger(effect.waterCost)&&effect.waterCost>0&&
    Number.isFinite(waterBefore)&&waterBefore>=effect.waterCost)return vitalityFromMoisture(m+effect.step);
 return vitalityFromMoisture(m);
}

/**
 * Read projection of an already validated canonical ledger. Admission checks the
 * real reserve; a past paid irrigation still counts when today's reserve is zero.
 */
function treeHistory(planet,treeId,effects){
 const state=planet?.state??planet,events=state?.events??[],seen=new Set();
 let moisture=100,last=null;
 for(const event of events){
  if(!event||event.world!=='planet'||!Object.hasOwn(effects,event.action))continue;
  const effect=effects[event.action],change=event.changes?.[0];
  if(!effect||effect.treeId!==treeId||seen.has(event.id))continue;
  // The old event schema is preserved. An object grant cannot masquerade as a moisture event.
  if(change?.collection!=='resources'||change?.id!=='water'||change?.op!=='delta')continue;
  if(typeof event.id==='string')seen.add(event.id);
  const after=transitionTreeVitality(moisture,effect,effect.kind==='irrigate'?effect.waterCost:0).moisture;
  if(after!==moisture)last={action:event.action,eventId:event.id??null,before:moisture,after};
  moisture=after;
 }
 return {moisture,last};
}

export function treeVitality(planet,treeId='tree',effects=TREE_EFFECTS){
 return vitalityFromMoisture(treeHistory(planet,treeId,effects).moisture);
}

/** Optional renderer helper. Match eventId to the current clip to avoid replaying old foliage. */
export function lastTreeTransition(planet,treeId='tree',effects=TREE_EFFECTS){
 const last=treeHistory(planet,treeId,effects).last;
 return last?{action:last.action,eventId:last.eventId,
  from:vitalityFromMoisture(last.before),to:vitalityFromMoisture(last.after)}:null;
}

/** Call in both preview and atomic admission; the canonical definition debits the same cost. */
export function treeActionAvailable(planet,action,effects=TREE_EFFECTS){
 if(!Object.hasOwn(effects,action))return false;
 const effect=effects[action],s=planet?.state;
 if(!effect||s?.world!=='planet'||!s.objects?.[effect.treeId]||s.pending?.length)return false;
 const m=treeVitality(planet,effect.treeId,effects).moisture;
 return transitionTreeVitality(m,effect,planet.simulation?.resources?.water).moisture!==m;
}
