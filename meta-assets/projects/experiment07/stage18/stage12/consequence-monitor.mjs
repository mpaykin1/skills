// Generic evidence-based assessment. No moral scalar, no physical writes, no inferred facts from UI.
const copy=x=>JSON.parse(JSON.stringify(x));
const text=v=>typeof v==='string'&&v.length>0&&v.length<=160;
const boolOrUnknown=v=>v===true||v===false||v===null;
const TYPES=new Set(['harm','aid','coercion','cost','deception','omission','preservation']);
export function classifyLethalForce(f){
 if(f.kind!=='harm'||f.outcome!=='death'||f.attribution!=='direct')return 'undetermined';
 // Authored choice or faction cannot establish necessity. Unknown is not false.
 if(f.imminentThreat===false||f.nonlethalAvailable===true||f.proportionate===false)return 'avoidable';
 if(f.imminentThreat===true&&f.nonlethalAvailable===false&&f.proportionate===true&&f.protectivePurpose===true)return 'necessary';
 return 'undetermined';
}
function validate(f){
 if(!f||!text(f.id)||!text(f.actorId)||!text(f.targetId)||!TYPES.has(f.kind)||!['direct','contributed','unknown'].includes(f.attribution))throw Error('Invalid consequence fact');
 if(!text(f.outcome))throw Error('Missing observed outcome');
 if(f.kind==='harm'){
  if(!['injury','death'].includes(f.outcome))throw Error('Invalid harm outcome');
  for(const key of ['imminentThreat','nonlethalAvailable','proportionate','protectivePurpose','noncombatant'])if(!boolOrUnknown(f[key]))throw Error('Explicit threat context or null required: '+key);
 }
 if(f.kind==='cost'&&(!Number.isFinite(f.amount)||f.amount<0||!text(f.unit)))throw Error('Invalid actual cost');
 if(f.kind==='coercion'&&!['choice_removed','choice_preserved','unchanged'].includes(f.outcome))throw Error('Invalid autonomy outcome');
 return copy(f);
}
export function createConsequenceMonitor({token,run,cursor,actorId,declaredIntent,maxFacts=256}){
 if(!text(token?.id)||!text(token.experiment)||!text(token.choice)||!text(actorId)||!Number.isSafeInteger(run)||run<0||!Number.isSafeInteger(cursor)||cursor<0||!Number.isInteger(maxFacts)||maxFacts<1||maxFacts>1024)throw Error('Invalid consequence context');
 const intent=copy(declaredIntent);const facts=new Map();let seq=cursor,blocked=null;
 function observe(journal){
  if(blocked)return;
  if(!journal||journal.run!==run||journal.gap||!Number.isSafeInteger(journal.seq)||journal.seq<seq||!Array.isArray(journal.events)){blocked='journal_discontinuity';return;}
  let next=seq;
  for(const e of journal.events)if(e?.run!==run||e.seq!==++next){blocked='event_sequence';return;}
  if(next!==journal.seq){blocked='event_sequence';return;}
  try{
   for(const e of journal.events){
    if(e.kind!=='moral:fact'||e.data?.transactionId!==token.id)continue;
    if(e.data.experiment!==token.experiment)throw Error('Experiment mismatch');
    const f=validate(e.data.fact);
    if(f.actorId!==actorId)throw Error('Actor attribution mismatch');
    const old=facts.get(f.id);
    if(old){if(JSON.stringify(old.fact)!==JSON.stringify(f))throw Error('Conflicting fact ID');continue;}
    if(facts.size>=maxFacts)throw Error('Fact capacity exceeded');
    facts.set(f.id,{seq:e.seq,fact:f});
   }
   seq=journal.seq;
  }catch(e){blocked=e.message;}
 }
 function assess(receipt=null){
  const entries=[...facts.values()],all=entries.map(e=>e.fact),direct=all.filter(f=>f.attribution==='direct');
  const deaths=direct.filter(f=>f.kind==='harm'&&f.outcome==='death');
  const byTarget=new Map();let duplicateDeath=false;for(const f of deaths){if(byTarget.has(f.targetId)){duplicateDeath=true;continue;}byTarget.set(f.targetId,classifyLethalForce(f));}
  const lethal=[...byTarget].map(([targetId,classification])=>({targetId,classification}));
  const missing=[];
  if(duplicateDeath)missing.push('duplicate_death_target');
  if(receipt?.effects?.kill){
   if(!lethal.length)missing.push('attributed_death_and_threat_context');
   else if(lethal.some(x=>x.classification==='undetermined'))missing.push('lethal_necessity_unknown');
   else if(lethal.some(x=>x.classification!==receipt.effects.kill))missing.push('lethal_classification_conflict');
  }else if(receipt&&lethal.length)missing.push('unreconciled_death');
  if(receipt?.effects?.autonomyImpact&&!direct.some(f=>f.kind==='coercion'&&f.outcome===receipt.effects.autonomyImpact))missing.push('autonomy_evidence_missing');
  if(receipt&&Object.hasOwn(receipt.effects??{},'cost')&&!direct.some(f=>f.kind==='cost'&&f.unit==='energy'&&f.amount===receipt.effects.cost))missing.push('actual_energy_cost_missing');
  return copy({transactionId:token.id,experiment:token.experiment,choice:token.choice,intent,blocked,cursor:seq,evidence:entries,lethal,
   consequences:{aid:all.filter(f=>f.kind==='aid'),harm:all.filter(f=>f.kind==='harm'),noncombatantHarm:all.filter(f=>f.kind==='harm'&&f.noncombatant===true),coercion:all.filter(f=>f.kind==='coercion'),cost:all.filter(f=>f.kind==='cost'),deception:all.filter(f=>f.kind==='deception'),omission:all.filter(f=>f.kind==='omission'),preservation:all.filter(f=>f.kind==='preservation')},
   missing,verification:blocked?'blocked':missing.length?'reconciliation_required':entries.length?'observed_facts_only':'no_attributed_facts',
   // The receipt still must pass the existing authoritative runtime; this is an additional gate.
   canCommit:!blocked&&!missing.length});
 }
 return Object.freeze({observe,assess});
}
