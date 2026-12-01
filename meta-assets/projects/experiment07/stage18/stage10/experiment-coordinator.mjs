// A coordinator, not another simulation. Only trusted world adapters can report completed actions.
import campaign from './campaign.mjs';
import {createTreeActionHandlers} from '../stage18/tree-handlers.mjs';
import {createSceneOrder} from '../stage11/order-rules.mjs';
import {createConsequenceMonitor} from '../stage12/consequence-monitor.mjs';
import {describeIntent} from '../stage12/dilemmas.mjs';
import {createMemoryLedger} from '../stage14/memory-ledger.mjs';
import {createMemoryCollector} from '../stage14/memory-collector.mjs';
import {createClaimLedger} from '../stage15/claim-ledger.mjs';
import {createClaimCollector} from '../stage15/claim-collector.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
export function createExperimentCoordinator({runtime,world,handlers={},playerActorId='player',memoryContext=null,claimContext=null}){
 if(!runtime||typeof world?.snapshot!=='function'||typeof world?.planExperiment!=='function'||typeof world?.since!=='function')throw Error('Missing experiment dependencies');
 const treeHandlers=createTreeActionHandlers();
 const handlerFor=(scene,choice)=>handlers[scene]?.[choice]??treeHandlers[scene]?.[choice];
 let active=null,blocked=null,order=null;const consequenceHistory=[];
 if(memoryContext&&(typeof memoryContext.resolveIdentity!=='function'||typeof memoryContext.campaignId!=='string'))throw Error('Missing persistent memory context');
 let memory=memoryContext?createMemoryLedger({campaignId:memoryContext.campaignId,saveData:memoryContext.saveData??null}):null;
 if(claimContext&&(typeof claimContext.resolveIdentity!=='function'||typeof claimContext.campaignId!=='string'))throw Error('Missing claim context');
 let claims=claimContext?createClaimLedger({campaignId:claimContext.campaignId,saveData:claimContext.saveData??null}):null;
 function observeOrder(){if(!order||order.view().state!=='active')return;const v=order.view(),w=world.snapshot();order.observe(world.since(v.cursor),w.clock);const state=order.view().state;if(state==='blocked'||state==='expired')blocked='order_'+state;}
 const readiness=()=>{
  const v=runtime.view();if(!v.scene)return {ready:false,reason:'campaign_complete'};
  const w=world.snapshot(),p=world.planExperiment(v.scene.id);
  const problems=[];
  if(w.state!=='play'||w.cinematic)problems.push('world_not_playing');
  if(!Number.isFinite(w.clock))problems.push('world_clock_missing');
  if(p.requiresBiomeChange)problems.push('wrong_biome');
  if(p.missingLocations.length)problems.push('missing_locations');
  if(p.requiresActorBinding.length)problems.push('unbound_actors');
  const available=v.scene.choices.filter(c=>{const h=handlerFor(v.scene.id,c.id);return typeof h?.begin==='function'&&typeof h?.poll==='function'&&(typeof h.ready!=='function'||h.ready(w));}).map(c=>c.id);
  if(!available.length)problems.push('world_handlers_missing');
  return {ready:problems.length===0,problems,available,plan:p};
 };
 const view=()=>({narrative:runtime.view(),readiness:readiness(),active:active?copy({token:active.token,run:active.run,cursor:active.cursor}):null,blocked,order:order?order.view():null,consequences:active?.assessment??consequenceHistory.at(-1)??null,consequenceHistory:copy(consequenceHistory),memory:memory?memory.view():null,claims:claims?claims.view():null});
 function open(){if(blocked||active)throw Error('Unresolved experiment');const r=readiness();if(!r.ready)throw Error(r.problems.join(','));const phase=runtime.view().phase;if(phase==='idle'){const proposed=createSceneOrder({scene:runtime.view().scene,journal:world.since(0),world:world.snapshot()});runtime.issue();order=proposed;}if(runtime.view().phase==='order')runtime.open();return view();}
 function select(id){
  if(blocked||active||runtime.view().phase!=='deliberation')throw Error('Experiment not ready');
  observeOrder();if(blocked||!order)throw Error('Order unavailable');
  const r=readiness();if(!r.ready||!r.available.includes(id))throw Error('Action handler not available');
  const journal=world.since(0),h=handlerFor(runtime.view().scene.id,id),baseline=world.snapshot();
  const scene=runtime.view().scene,declaredIntent=describeIntent(scene,id),classification=declaredIntent.orderResponse;
  const v=runtime.select(id);order.select({choice:id,classification,transactionId:v.pending.id});active={token:v.pending,run:journal.run,cursor:journal.seq,baseline,handler:h,assessment:null,monitor:createConsequenceMonitor({token:v.pending,run:journal.run,cursor:journal.seq,actorId:playerActorId,declaredIntent}),memoryCollector:memory?createMemoryCollector({token:v.pending,run:journal.run,cursor:journal.seq,resolveIdentity:memoryContext.resolveIdentity}):null,claimCollector:claims?createClaimCollector({token:v.pending,run:journal.run,cursor:journal.seq,resolveIdentity:claimContext.resolveIdentity,ledger:claims}):null};
  try{h.begin({token:copy(active.token),baseline:copy(baseline),plan:copy(r.plan),run:journal.run,cursor:journal.seq});}catch(e){blocked='handler_start_uncertain';throw e;}
  return view();
 }
 function tick(){
  if(blocked)return;observeOrder();if(!active||blocked)return;
  const a=active,j=world.since(a.cursor);
  if(j.run!==a.run||j.gap){blocked='world_reset_or_event_gap';return;}
  a.claimCollector?.observe(j);if(a.claimCollector?.view().blocked){blocked='claim_evidence_invalid';return;}
  a.memoryCollector?.observe(j);if(a.memoryCollector?.view().blocked){blocked='memory_evidence_invalid';return;}
  a.monitor.observe(j);a.assessment=a.monitor.assess();if(a.assessment.blocked){blocked='consequence_evidence_invalid';return;}
  const w=world.snapshot();let result;
  try{result=a.handler.poll({token:copy(a.token),baseline:copy(a.baseline),world:w,events:j.events,run:j.run,seq:j.seq,gap:j.gap});}
  catch(e){blocked='world_handler_error';return;}
  a.cursor=j.seq;if(!result)return;
  observeOrder();if(blocked)return;
  const tail=world.since(a.cursor);a.monitor.observe(tail);a.memoryCollector?.observe(tail);a.claimCollector?.observe(tail);a.cursor=tail.seq;
  const claimEvidence=a.claimCollector?.view();if(claimEvidence?.blocked){blocked='claim_evidence_invalid';return;}
  const observedMemory=a.memoryCollector?.view();if(observedMemory?.blocked){blocked='memory_evidence_invalid';return;}
  // Receipt must originate from the handler's observed outcomes, not authored expectations.
  try{
   if(result.status==='completed'){a.assessment=a.monitor.assess(result);if(!a.assessment.canCommit){blocked='consequence_reconciliation_required';return;}const nextMemory=memory?.fork();nextMemory?.append(a.token.id,a.token.experiment,observedMemory.facts);const nextClaims=a.claimCollector?.commit()??null;runtime.confirm(result);runtime.commit();memory=nextMemory??null;claims=nextClaims;order.settle({transactionId:a.token.id,committedChoice:a.token.choice});consequenceHistory.push(copy(a.assessment));active=null;}
   else if(result.status==='failed'){a.assessment=a.monitor.assess();if(a.assessment.blocked||a.assessment.evidence.length||observedMemory?.facts.length||claimEvidence?.count){blocked='failed_action_has_consequences';return;}runtime.fail(result);order.clearDecision(a.token.id);active=null;}
   else if(result.status==='cancelled'){a.assessment=a.monitor.assess();if(a.assessment.blocked||a.assessment.evidence.length||observedMemory?.facts.length||claimEvidence?.count){blocked='cancelled_action_has_consequences';return;}runtime.cancel(result);order.clearDecision(a.token.id);active=null;}
   else blocked='unknown_handler_status';
  }catch(e){blocked='reconciliation_required';}
 }
 function next(){if(active||blocked)throw Error('Unresolved experiment');runtime.next();order=null;return view();}
 function retry(){if(active||blocked)throw Error('Unresolved experiment');runtime.retry();return view();}
 return Object.freeze({view,open,select,tick,next,retry,inspectClaims(observerId){return claims?.forObserver(observerId)??[];},exportClaims(){if(active||blocked)throw Error('Unresolved world action');return claims?.save()??null;},exportMemory(){if(active||blocked)throw Error('Unresolved world action');return memory?.save()??null;},recall(observerId,subjectId=null){return memory?.recall(observerId,subjectId)??[];},save(){if(active||blocked)throw Error('Unresolved world action');return runtime.save();}});
}
// Safe, read-only scene preview used by the original engine until trusted handlers and native runtime are connected.
// Never progress a campaign or create a receipt from a preview.
export function createExperimentPreview(){
 const state=campaign.create();
 return Object.freeze({scene:()=>campaign.observe(state),catalog:()=>campaign.scenes(),version:campaign.version});
}
