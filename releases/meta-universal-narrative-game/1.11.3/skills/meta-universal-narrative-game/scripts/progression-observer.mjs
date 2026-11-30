// Observe an existing progression system. Do not mutate its stages or unlocks.
export function progressionView({stage,points,required,maxStage,active,ended=false}){
 if(!Number.isSafeInteger(maxStage)||maxStage<1||!Number.isSafeInteger(stage)||stage<0||stage>maxStage||!Number.isFinite(points)||points<0||!Number.isFinite(required)||required<=0||typeof active!=='boolean'||typeof ended!=='boolean')return {valid:false};
 return {valid:true,stage,maxStage,points,required,active,ended,fraction:active?Math.min(1,(stage+Math.min(1,points/required))/maxStage):0,complete:active&&stage===maxStage&&!ended};
}
// Only accept evidence from this run and after the action began. A loaded or debug state
// cannot retroactively confirm an action.
export function createProgressionObserver({run,cursor,maxEvents=256}){
 if(!Number.isSafeInteger(run)||run<0||!Number.isSafeInteger(cursor)||cursor<0||!Number.isInteger(maxEvents)||maxEvents<1||maxEvents>4096)throw Error('Invalid progression observation');
 let seq=cursor,blocked=null;const facts=[];
 function observe(j){
  if(blocked)return;
  if(!j||j.run!==run||j.gap||!Number.isSafeInteger(j.seq)||j.seq<seq||!Array.isArray(j.events)){blocked='journal_discontinuity';return;}
  let n=seq;for(const e of j.events)if(e?.run!==run||e.seq!==++n){blocked='sequence_discontinuity';return;}
  if(n!==j.seq){blocked='sequence_incomplete';return;}
  for(const e of j.events){
   if(typeof e.kind!=='string'||!e.kind.startsWith('tree:'))continue;
   if(facts.length>=maxEvents){blocked='evidence_capacity';return;}
   facts.push(JSON.parse(JSON.stringify(e)));
  }
  seq=j.seq;
 }
 return Object.freeze({observe,view:()=>({blocked,cursor:seq,facts:JSON.parse(JSON.stringify(facts))})});
}
