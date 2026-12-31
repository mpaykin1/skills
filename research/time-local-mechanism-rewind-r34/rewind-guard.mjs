// Original generic access guard for an already registered authoritative temporal zone.
// It does not move geometry, fabricate an emitter, or own the host checkpoint.
export function localRewindGuard({engine,zone,occupied,hostRateSet=[-1,0,.5,1,2],onRate=()=>{}}){
 if(!engine||typeof engine.history!=='function'||typeof engine.setRate!=='function'||typeof occupied!=='function'||typeof zone!=='string')throw Error('authoritative temporal zone required');
 const allowed=new Set(hostRateSet);
 if(!allowed.has(-1)||!allowed.has(0)||!allowed.has(1))throw Error('local rewind policy missing');
 const read=()=>{const h=engine.history(zone);if(!Number.isInteger(h.tick)||!Number.isInteger(h.oldestTick)||h.tick<h.oldestTick||h.oldestTick<0)throw Error('invalid authoritative history');return h;};
 const put=(value,reason)=>{engine.setRate(zone,value);onRate(value,reason);return {accepted:true,rate:value,reason};};
 function command(value){
  if(!allowed.has(value))throw Error('unsupported local rate');
  const h=read();
  // No movement/reversal under an occupied mechanical closing envelope.
  // Host also MUST reject unsafe restore/simulate via real collision validator.
  if(value!==0&&occupied())return {accepted:false,rate:h.rate,reason:'occupied-envelope'};
  if(value<0&&h.tick===h.oldestTick)return put(0,'retained-origin');
  return put(value,null);
 }
 function afterStep(outcome){
  if(!outcome||outcome.id!==zone)throw Error('matching actual zone outcome required');
  const h=read();
  if(!outcome.ok)return put(0,'host-transaction-rejected');
  if(h.rate<0&&h.tick===h.oldestTick)return put(0,'retained-origin');
  return {accepted:true,rate:h.rate,reason:null};
 }
 return Object.freeze({command,afterStep,history:read});
}
// Event samples are absolute-time deterministic source observations, not emission commands.
// Compose disjoint ownership exactly once; reject duplicate identities rather than hide them.
export function composeOwnedRecords({world,local,owned,id=r=>r.id,owner=r=>r.owner}){
 if(!Array.isArray(world)||!Array.isArray(local)||!(owned instanceof Set))throw Error('actual source ownership partition required');
 const out=[],seen=new Set();
 function take(q,localScope){
  if(owned.has(owner(q))!==localScope) return;
  const k=id(q);if(k===undefined||seen.has(k))throw Error('duplicate/missing source event identity');
  seen.add(k);out.push(q);
 }
 for(const q of world)take(q,false);for(const q of local)take(q,true);
 return out;
}
