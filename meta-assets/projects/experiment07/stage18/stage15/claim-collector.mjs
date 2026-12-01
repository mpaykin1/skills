// Collect in-game communications from a trusted world journal, resolving local identities.
export function createClaimCollector({token,run,cursor,resolveIdentity,ledger}){
 let seq=cursor,blocked=null,count=0;const draft=ledger.fork();
 function observe(journal){
  if(blocked)return;
  if(!journal||journal.run!==run||journal.gap||!Number.isSafeInteger(journal.seq)||journal.seq<seq||!Array.isArray(journal.events)){blocked='claim_journal_discontinuity';return;}
  let n=seq;for(const e of journal.events)if(e?.run!==run||e.seq!==++n){blocked='claim_sequence';return;}
  if(n!==journal.seq){blocked='claim_sequence';return;}
  try{
   for(const e of journal.events){
    if(e.kind!=='claim:fact'||e.data?.transactionId!==token.id)continue;
    const d=e.data;if(d.experiment!==token.experiment)throw Error('Claim context mismatch');
    const f={...d.fact,transactionId:token.id,experiment:token.experiment,run,seq:e.seq};
    for(const key of ['speaker','recipient','subject','observer','source']){
     if(Object.hasOwn(f,key+'LocalId')){const v=resolveIdentity(run,f[key+'LocalId']);if(!v)throw Error('Unbound claim participant');f[key+'Id']=v;delete f[key+'LocalId'];}
     else if(Object.hasOwn(f,key+'Id'))throw Error('Use explicitly bound local identity');
    }
    draft.apply(f);count++;
   }
   seq=journal.seq;
  }catch(e){blocked=e.message;}
 }
 return Object.freeze({observe,view:()=>({blocked,count}),commit(){if(blocked)throw Error('Claim evidence blocked');return draft;}});
}
// Explicit communication choices; concealment alone is not a spoken falsehood.
export const REPORT_CHOICES=Object.freeze({'08':['truth','lie'],'resource_sabotage':['deceive'],'16':['divert'],'17':['betray']});
