// Collect only explicitly witnessed, trusted memory facts linked to this transaction.
export function createMemoryCollector({token,run,cursor,resolveIdentity}){
 let seq=cursor,blocked=null;const facts=new Map();
 function observe(journal){
  if(blocked)return;
  if(!journal||journal.run!==run||journal.gap||!Number.isSafeInteger(journal.seq)||journal.seq<seq||!Array.isArray(journal.events)){blocked='memory_journal_discontinuity';return;}
  let n=seq;for(const e of journal.events)if(e?.run!==run||e.seq!==++n){blocked='memory_sequence';return;}if(n!==journal.seq){blocked='memory_sequence';return;}
  try{for(const e of journal.events){
   if(e.kind!=='memory:fact'||e.data?.transactionId!==token.id)continue;
   const d=e.data;if(d.experiment!==token.experiment||typeof d.observerLocalId!=='string'||typeof d.subjectLocalId!=='string')throw Error('Memory context mismatch');
   const observerId=resolveIdentity(run,d.observerLocalId),subjectId=resolveIdentity(run,d.subjectLocalId);
   if(!observerId||!subjectId)throw Error('Unbound memory participant');
   const fact={id:d.id,transactionId:token.id,experiment:token.experiment,observerId,subjectId,kind:d.kind,intensity:d.intensity,source:d.source,run,seq:e.seq};
   if(facts.has(fact.id))throw Error('Duplicate observed memory');
   if(facts.size>=256)throw Error('Memory transaction capacity');
   facts.set(fact.id,fact);
  }seq=journal.seq;}catch(e){blocked=e.message;}
 }
 return Object.freeze({observe,view:()=>({blocked,facts:[...facts.values()].map(f=>({...f}))})});
}
