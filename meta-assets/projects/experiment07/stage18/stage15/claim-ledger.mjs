// Fictional in-game claims and observer-specific evidence; no knowledge inferred from choices.
const clone=x=>JSON.parse(JSON.stringify(x));
const id=x=>typeof x==='string'&&x.length>0&&x.length<=180;
const scalar=x=>typeof x==='boolean'||(typeof x==='string'&&x.length<=180)||(typeof x==='number'&&Number.isFinite(x));
export function createClaimLedger({campaignId,saveData=null,maxEvents=4096}={}){
 if(!id(campaignId)||!Number.isInteger(maxEvents)||maxEvents<1||maxEvents>10000)throw Error('Invalid claim scope');
 const claims=new Map(),observations=new Map(),events=new Map();let log=[];
 function apply(input){
  if(!input||!id(input.id)||!id(input.transactionId)||!id(input.experiment)||!Number.isSafeInteger(input.run)||input.run<0||!Number.isSafeInteger(input.seq)||input.seq<1)throw Error('Invalid claim event');
  const e=clone(input),old=events.get(e.id);
  if(old){if(JSON.stringify(old)!==JSON.stringify(e))throw Error('Conflicting claim event');return;}
  if(log.length>=maxEvents)throw Error('Claim ledger capacity');
  if(e.type==='claim'){
   if(!id(e.speakerId)||!id(e.recipientId)||e.speakerId===e.recipientId||!id(e.subjectId)||!id(e.field)||!id(e.referenceId)||!scalar(e.value))throw Error('Invalid claim');
   claims.set(e.id,e);
  }else if(e.type==='evidence'){
   const c=claims.get(e.claimId);
   if(!c||!id(e.observerId)||!id(e.sourceId)||e.subjectId!==c.subjectId||e.field!==c.field||e.referenceId!==c.referenceId||!scalar(e.value)||!['direct','verified_record','witness_report'].includes(e.sourceKind))throw Error('Invalid claim evidence');
   if(!['recipient','authorized_witness'].includes(e.access)||e.access==='recipient'&&e.observerId!==c.recipientId)throw Error('Observer not authorized');
   const k=JSON.stringify([e.observerId,e.claimId]),list=observations.get(k)??[];
   if(list.some(x=>x.sourceId===e.sourceId&&x.value!==e.value))throw Error('Conflicting evidence source');
   list.push(e);observations.set(k,list);
  }else if(e.type==='intent_evidence'||e.type==='betrayal_evidence'){
   const c=claims.get(e.claimId);
   if(!c||!id(e.observerId)||!id(e.sourceId)||!['recipient','authorized_witness'].includes(e.access)||e.access==='recipient'&&e.observerId!==c.recipientId)throw Error('Invalid intent evidence');
   if(e.type==='intent_evidence'&&(e.knownFalse!==true||e.deliberate!==true))throw Error('Intent not established');
   if(e.type==='betrayal_evidence'&&(!id(e.dutyId)||e.dutyBreached!==true||e.harmConfirmed!==true))throw Error('Betrayal not established');
   const k=JSON.stringify([e.observerId,e.claimId]),list=observations.get(k)??[];list.push(e);observations.set(k,list);
  }else throw Error('Unknown claim event');
  events.set(e.id,e);log.push(e);
 }
 function inspect(observerId,claimId){
  const c=claims.get(claimId),list=observations.get(JSON.stringify([observerId,claimId]))??[];
  if(!c||c.recipientId!==observerId&&!list.length)return null;
  const facts=list.filter(e=>e.type==='evidence'),strong=facts.filter(e=>e.sourceKind!=='witness_report');
  const values=new Set(strong.map(e=>JSON.stringify(e.value)));
  const contradictions=facts.filter(e=>e.value!==c.value);
  const accuracy=values.size>1?'conflicting':values.size===1?(strong[0].value===c.value?'confirmed_true':'confirmed_false'):contradictions.length?'suspected':'unverified';
  const lie=accuracy==='confirmed_false'&&list.some(e=>e.type==='intent_evidence');
  const betrayal=lie&&list.some(e=>e.type==='betrayal_evidence');
  return {claimId,speakerId:c.speakerId,recipientId:c.recipientId,subjectId:c.subjectId,field:c.field,referenceId:c.referenceId,claimedValue:c.value,accuracy,lieConfirmed:lie,betrayalConfirmed:betrayal,evidenceIds:list.map(e=>e.id)};
 }
 if(saveData){const p=typeof saveData==='string'?JSON.parse(saveData):clone(saveData);if(p.version!==1||p.campaignId!==campaignId||!Array.isArray(p.events))throw Error('Invalid claim save');for(const e of p.events)apply(e);}
 const save=()=>({version:1,campaignId,events:clone(log)});
 return Object.freeze({apply,inspect,save,view:()=>({campaignId,claimCount:claims.size,eventCount:log.length}),forObserver:observerId=>[...claims.keys()].map(c=>inspect(observerId,c)).filter(Boolean),fork:()=>createClaimLedger({campaignId,saveData:save(),maxEvents})});
}
