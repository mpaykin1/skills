// Persistent fictional character memory. No world writes or inference from declared choices.
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=x=>Math.max(0,Math.min(1,x));
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=180;
const WEIGHTS=Object.freeze({help:[.22,.16,.04],protection:[.26,.22,.04],promise_kept:[.16,.04,.25],promise_broken:[-.20,-.05,-.30],harm:[-.30,-.12,-.08],coercion:[-.26,-.10,-.12],betrayal_confirmed:[-.45,-.20,-.40],shared_experience:[.04,.10,0],loss:[0,0,0],repair:[.10,.04,.06]});
function normalize(f){
 if(!f||![f.id,f.observerId,f.subjectId,f.transactionId,f.experiment].every(validId)||f.observerId===f.subjectId||!Object.hasOwn(WEIGHTS,f.kind)||!Number.isFinite(f.intensity)||f.intensity<0||f.intensity>1||!['experienced','witnessed','verified_report'].includes(f.source)||!Number.isSafeInteger(f.run)||f.run<0||!Number.isSafeInteger(f.seq)||f.seq<1)throw Error('Invalid memory fact');
 return {id:f.id,observerId:f.observerId,subjectId:f.subjectId,transactionId:f.transactionId,experiment:f.experiment,kind:f.kind,intensity:f.intensity,source:f.source,run:f.run,seq:f.seq};
}
export function createMemoryLedger({campaignId,saveData=null,maxFacts=2048}={}){
 if(!validId(campaignId)||!Number.isSafeInteger(maxFacts)||maxFacts<1||maxFacts>10000)throw Error('Invalid memory scope');
 let facts=new Map(),relations=new Map(),transactions=new Map();
 const key=(a,b)=>JSON.stringify([a,b]);
 function append(transactionId,experiment,input){
  if(!validId(transactionId)||!validId(experiment)||!Array.isArray(input))throw Error('Invalid memory transaction');
  const batch=input.map(normalize);if(batch.some(f=>f.transactionId!==transactionId||f.experiment!==experiment))throw Error('Memory transaction mismatch');
  const old=transactions.get(transactionId);if(old){if(JSON.stringify(old)!==JSON.stringify({experiment,facts:batch}))throw Error('Conflicting memory transaction');return;}
  const ids=new Set();for(const f of batch){if(ids.has(f.id)||facts.has(f.id))throw Error('Repeated memory fact');ids.add(f.id);}
  if(facts.size+batch.length>maxFacts||transactions.size>=maxFacts)throw Error('Memory capacity; preserve existing facts');
  for(const f of batch){
   facts.set(f.id,f);const k=key(f.observerId,f.subjectId);
   const r=relations.get(k)??{observerId:f.observerId,subjectId:f.subjectId,trust:.5,attachment:0,reliability:.5,lossKnown:false,count:0};
   const [t,a,v]=WEIGHTS[f.kind],weight=f.intensity*(f.source==='verified_report'?.65:1);
   r.trust=clamp(r.trust+t*weight);r.attachment=clamp(r.attachment+a*weight);r.reliability=clamp(r.reliability+v*weight);r.count++;
   if(f.kind==='loss')r.lossKnown=true;
   relations.set(k,r);
  }
  transactions.set(transactionId,{experiment,facts:batch});
 }
 if(saveData!==null){
  const p=typeof saveData==='string'?JSON.parse(saveData):clone(saveData);
  if(p?.version!==1||p.campaignId!==campaignId||!Array.isArray(p.transactions))throw Error('Unsupported memory save');
  for(const t of p.transactions)append(t.transactionId,t.experiment,t.facts);
 }
 const save=()=>({version:1,campaignId,transactions:[...transactions].map(([transactionId,t])=>({transactionId,...clone(t)}))});
 const relation=(observerId,subjectId)=>{const r=relations.get(key(observerId,subjectId));return r?clone(r):null;};
 const view=()=>({campaignId,factCount:facts.size,transactionCount:transactions.size,relations:[...relations.values()].map(clone)});
 return Object.freeze({append,save,relation,view,recall(observerId,subjectId=null){return [...facts.values()].filter(f=>f.observerId===observerId&&(subjectId===null||f.subjectId===subjectId)).map(clone);},fork(){return createMemoryLedger({campaignId,saveData:save(),maxFacts});}});
}
