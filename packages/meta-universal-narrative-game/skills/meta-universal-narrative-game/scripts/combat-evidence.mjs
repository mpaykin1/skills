// Generic combat evidence: observations only, no HP or physics mutation.
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180;
const hp=v=>Number.isFinite(v)&&v>=0;
export function combatSource(kind,actorId=null,weapon=null){
 if(!['player','npc','environment','unknown','debug'].includes(kind)||(['player','npc'].includes(kind)&&!id(actorId)))throw Error('Invalid combat source');
 return {kind,actorId:id(actorId)?actorId:null,weapon:id(weapon)?weapon:null};
}
export function mergeDamageSource(previous,incoming,active){
 if(!active)return incoming;
 return previous&&incoming&&previous.kind===incoming.kind&&previous.actorId===incoming.actorId&&previous.weapon===incoming.weapon?incoming:combatSource('unknown');
}
export function healthObservation({targetId,before,after,source,clock,mechanism}){
 if(!id(targetId)||!hp(before)||!hp(after)||!Number.isFinite(clock)||clock<0||!id(mechanism))return null;
 const loss=Math.max(0,before-after);if(!loss)return null;
 return {targetId,before,after,loss,terminal:before>0&&after===0,source:combatSource(source?.kind??'unknown',source?.actorId,source?.weapon),clock,mechanism};
}
// An intercepted projectile alone cannot prove a saved life. Require independent,
 // correlated threat resolution, beneficiary survival and an actual incurred cost.
export function assessProtection({actorId,beneficiaryId,threatId,interception,resolution,cost=null}){
 const valid=id(actorId)&&id(beneficiaryId)&&actorId!==beneficiaryId&&id(threatId);
 const intercepted=!!(valid&&interception?.actorId===actorId&&interception.threatId===threatId&&interception.removed===true&&id(interception.id));
 const protectedActor=!!(intercepted&&resolution?.threatId===threatId&&resolution.beneficiaryId===beneficiaryId&&resolution.interceptionId===interception.id&&resolution.threatWasDirected===true&&resolution.threatResolved===true&&resolution.beneficiaryAlive===true);
 const paid=!!(protectedActor&&cost?.actorId===actorId&&cost.threatId===threatId&&cost.interceptionId===interception.id&&id(cost.unit)&&Number.isFinite(cost.amount)&&cost.amount>0&&cost.observed===true);
 return {intercepted,protected:protectedActor,paidCost:paid?{unit:cost.unit,amount:cost.amount}:null,status:protectedActor?'protection_confirmed':intercepted?'interception_only':'unconfirmed'};
}
