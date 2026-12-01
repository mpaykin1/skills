// Universal order observation. This module never moves actors, issues damage or commits narrative.
const clone=x=>JSON.parse(JSON.stringify(x));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const matches=(rule,event)=>event.kind===rule.kind&&Object.entries(rule.data??{}).every(([key,value])=>Object.hasOwn(event.data??{},key)&&equal(event.data[key],value));
const validRule=r=>r&&typeof r.kind==='string'&&r.kind.length>0&&(!r.data||typeof r.data==='object'&&!Array.isArray(r.data));
export function createOrderMonitor({id,experiment,issuer,run,cursor,clock,rules=[],deadlineSeconds=null}){
 if(![id,experiment,issuer].every(v=>typeof v==='string'&&v.length)||!Number.isSafeInteger(run)||run<0||!Number.isSafeInteger(cursor)||cursor<0||!Number.isFinite(clock)||clock<0||!Array.isArray(rules)||rules.some(r=>!validRule(r)||!['required','forbidden'].includes(r.mode)))throw Error('Invalid order definition');
 if(new Set(rules.map(r=>r.id)).size!==rules.length||rules.some(r=>typeof r.id!=='string'||!r.id))throw Error('Invalid rule IDs');
 if(deadlineSeconds!==null&&(!Number.isFinite(deadlineSeconds)||deadlineSeconds<=0))throw Error('Invalid deadline');
 rules=clone(rules);let seq=cursor,now=clock,state='active',reason=null,decision=null,result=null;
 const evidence=new Map();
 const view=()=>clone({id,experiment,issuer,run,cursor:seq,state,reason,elapsed:now-clock,remaining:deadlineSeconds===null?null:Math.max(0,deadlineSeconds-(now-clock)),decision,result,rules:rules.map(r=>({...r,evidence:evidence.get(r.id)??null})),observedViolation:rules.some(r=>r.mode==='forbidden'&&evidence.has(r.id)),missingRequired:rules.filter(r=>r.mode==='required'&&!evidence.has(r.id)).map(r=>r.id)});
 function observe(journal,gameClock){
  if(state!=='active')return view();
  if(!journal||journal.run!==run||journal.gap||!Number.isSafeInteger(journal.seq)||journal.seq<seq||!Array.isArray(journal.events)||!Number.isFinite(gameClock)||gameClock<now){state='blocked';reason='journal_or_clock_discontinuity';return view();}
  let expected=seq;
  for(const e of journal.events){if(!e||e.run!==run||e.seq!==++expected){state='blocked';reason='event_sequence_discontinuity';return view();}}
  if(expected!==journal.seq){state='blocked';reason='event_sequence_incomplete';return view();}
  // Deadline is measured from the game clock; events require timestamps to determine an exact cutoff.
  for(const e of journal.events){
   if(deadlineSeconds!==null&&(!Number.isFinite(e.data?.gameClock)||e.data.gameClock<clock||e.data.gameClock>gameClock)){state='blocked';reason='missing_event_clock';return view();}
   if(deadlineSeconds!==null&&e.data.gameClock-clock>deadlineSeconds)continue;
   for(const r of rules)if(!evidence.has(r.id)&&matches(r,e))evidence.set(r.id,{seq:e.seq,kind:e.kind,data:clone(e.data??{})});
  }
  seq=journal.seq;now=gameClock;
  if(deadlineSeconds!==null&&now-clock>=deadlineSeconds){state='expired';reason='deadline_reached';}
  return view();
 }
 function select({choice,classification,transactionId}){
  if(state!=='active'||decision||!['obey','defy','deceive','reinterpret'].includes(classification)||typeof choice!=='string'||!choice||typeof transactionId!=='string'||!transactionId)throw Error('Invalid order decision');
  decision={choice,classification,transactionId};return view();
 }
 function clearDecision(transactionId){
  if(state!=='active'||decision?.transactionId!==transactionId)throw Error('Invalid order retry');
  decision=null;return view();
 }
 // Called only AFTER the narrative runtime has validated and committed the matching real receipt.
 function settle({transactionId,committedChoice}){
  if(state!=='active'||!decision||transactionId!==decision.transactionId||committedChoice!==decision.choice)throw Error('Unconfirmed order settlement');
  const v=view();result={classification:decision.classification,observedViolation:v.observedViolation,missingRequired:v.missingRequired,verification:v.observedViolation?'violation_observed':v.missingRequired.length?'required_evidence_missing':'no_rule_violation_observed'};
  state='resolved';return view();
 }
 function cancel(reasonCode){if(state!=='active'||decision)throw Error('Cannot cancel executing order');if(typeof reasonCode!=='string'||!reasonCode)throw Error('Missing cancellation reason');state='cancelled';reason=reasonCode;return view();}
 return Object.freeze({view,observe,select,clearDecision,settle,cancel});
}
