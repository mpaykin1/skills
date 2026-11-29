// Precision Guard progress gate. Node.js standard library only. Not a gameplay verifier.
import {readFileSync,writeFileSync,renameSync} from "node:fs";
import {createHash} from "node:crypto";
function gate(ledger,plan,outcome=null,verify=()=>false){
 const fail=m=>{throw Error(m)}, nonempty=x=>typeof x==="string"&&x.trim().length>0, integer=x=>Number.isSafeInteger(x)&&x>=0;
 if(!ledger||!nonempty(ledger.project)||!Array.isArray(ledger.items)||!Array.isArray(ledger.cycles))fail("invalid ledger");
 const ids=new Set(), open=[];
 for(const t of ledger.items){
  if(!nonempty(t.id)||ids.has(t.id)||!nonempty(t.title)||!integer(t.priority)||!integer(t.missed)||!Array.isArray(t.milestones)||!t.milestones.length)fail("invalid task");
  ids.add(t.id);const ms=new Set();
  for(const m of t.milestones){if(!nonempty(m.id)||ms.has(m.id)||!nonempty(m.acceptance)||!["open","verified"].includes(m.state)||m.state==="verified"&&(!Array.isArray(m.evidence)||!m.evidence.length))fail("invalid milestone");ms.add(m.id)}
  if(t.milestones.some(m=>m.state==="open"))open.push(t);
 }
 if(!plan||!nonempty(plan.cycle)||plan.project!==ledger.project||ledger.cycles.some(c=>c.id===plan.cycle)||!Array.isArray(plan.targets)||!plan.targets.length||!nonempty(plan.baseline))fail("invalid/reused plan");
 const ranked=open.slice().sort((a,b)=>Number(b.missed>=2)-Number(a.missed>=2)||a.priority-b.priority||(a.lastAttempt??-1)-(b.lastAttempt??-1)||b.missed-a.missed||a.id.localeCompare(b.id));
 const emergency=plan.emergency;
 if(emergency&&(!nonempty(emergency.reason)||!nonempty(emergency.reproduction)||!nonempty(emergency.evidence)||!verify(emergency.evidence,emergency.sha256)))fail("emergency requires real reproduction evidence");
 const targetKeys=new Set();
 for(const x of plan.targets){
  const t=open.find(q=>q.id===x.id),m=t?.milestones.find(q=>q.id===x.milestone&&q.state==="open");
  if(!m||targetKeys.has(x.id+"\0"+x.milestone)||!["implement","unblock"].includes(x.mode)||!nonempty(x.action)||!nonempty(x.observation)||!nonempty(x.method))fail("plan needs an open milestone, implementation and observable acceptance");
  if(t.blocker&&x.mode!=="unblock")fail("blocked item requires blocker resolution first");
  if(x.mode==="unblock"&&(!t.blocker||!nonempty(x.blockerExit)||!nonempty(x.alternateRoute)))fail("unblock plan needs concrete exit criterion and alternate route");
  targetKeys.add(x.id+"\0"+x.milestone);
 }
 if(ranked.length&&!emergency&&!plan.targets.some(x=>x.id===ranked[0].id))fail("priority bypass: "+ranked[0].id);
 if(!outcome)return {accepted:true,priority:ranked[0]?.id??null};
 if(outcome.cycle!==plan.cycle||!Array.isArray(outcome.results)||!integer(outcome.beforeBytes)||!nonempty(outcome.beforeHash)||!verify(plan.baseline,outcome.beforeHash,outcome.beforeBytes))fail("invalid outcome/baseline");
 const changed=nonempty(outcome.candidate)&&outcome.candidate!==plan.baseline&&nonempty(outcome.afterHash)&&outcome.beforeHash!==outcome.afterHash;
 if(changed&&(!integer(outcome.afterBytes)||outcome.afterBytes>outcome.beforeBytes||outcome.assetParity!==true||outcome.gameplayParity!==true||!verify(outcome.candidate,outcome.afterHash,outcome.afterBytes)))fail("release budget/parity/artifact gate");
 if(!changed&&outcome.results.some(r=>r.status==="verified"))fail("cannot verify a game implementation without changed artifact");
 const next=JSON.parse(JSON.stringify(ledger)),advanced=new Set(),completed=[],seen=new Set();
 for(const r of outcome.results){
  const key=r.id+"\0"+r.milestone,x=plan.targets.find(t=>t.id===r.id&&t.milestone===r.milestone);
  if(!x||seen.has(key)||!["verified","unblocked","partial","blocked","failed"].includes(r.status))fail("invalid result target/status");
  seen.add(key);const t=next.items.find(q=>q.id===r.id),m=t.milestones.find(q=>q.id===r.milestone);
  if(!nonempty(r.observation)||!nonempty(r.nextAction))fail("result needs observation and next action");
  if(r.status==="verified"||r.status==="unblocked"){
   if(!Array.isArray(r.evidence)||!r.evidence.length||r.evidence.some(e=>!nonempty(e.path)||!nonempty(e.sha256)||!verify(e.path,e.sha256))||!nonempty(r.before)||!nonempty(r.after)||r.before===r.after)fail("progress needs distinct before/after and verified evidence files");
   if(r.status==="verified"){if(x.mode!=="implement")fail("unblock cannot close milestone");m.state="verified";m.evidence=r.evidence;completed.push(key)}
   else{if(x.mode!=="unblock"||!t.blocker)fail("not a planned blocker");delete t.blocker}
   advanced.add(t.id);
  }else if(r.status==="blocked"){
   if(!nonempty(r.blocker)||!nonempty(r.alternateRoute))fail("blocker needs cause and alternative");
   t.blocker={cause:r.blocker,alternateRoute:r.alternateRoute};
  }
  t.nextAction=r.nextAction;t.lastAttempt=ledger.cycles.length;
 }
 if(seen.size!==targetKeys.size)fail("missing planned outcome");
 for(const t of next.items){if(t.milestones.some(m=>m.state==="open"))t.missed=advanced.has(t.id)?0:t.missed+1;else t.missed=0}
 const priorityAdvanced=!ranked.length||advanced.has(ranked[0].id);
 const accepted=advanced.size>0&&(priorityAdvanced||Boolean(emergency));
 next.cycles.push({id:plan.cycle,accepted,advanced:[...advanced],completed,candidateHash:changed?outcome.afterHash:null});
 return {accepted,gameCandidate:changed,reason:accepted?"structural gate passed; independent gameplay acceptance still required":"no verified priority progress",ledger:next};
}
const [mode,ledgerPath,planPath,resultPath]=process.argv.slice(2);
try{
 const read=p=>JSON.parse(readFileSync(p,"utf8"));
 const verify=(p,hash,bytes)=>{try{const b=readFileSync(p);return (bytes===undefined||b.length===bytes)&&createHash("sha256").update(b).digest("hex")===hash}catch{return false}};
 if(!["plan","result"].includes(mode)||!ledgerPath||!planPath||mode==="result"&&!resultPath)throw Error("usage: node progress-guard.mjs plan|result ledger.json plan.json [result.json]");
 const r=gate(read(ledgerPath),read(planPath),mode==="result"?read(resultPath):null,verify);
 if(mode==="result"&&r.ledger){const tmp=ledgerPath+".tmp";writeFileSync(tmp,JSON.stringify(r.ledger,null,2)+"\n");renameSync(tmp,ledgerPath)}
 console.log(JSON.stringify({accepted:r.accepted,priority:r.priority,gameCandidate:r.gameCandidate,reason:r.reason}));if(!r.accepted)process.exitCode=2;
}catch(e){console.error(e.message);process.exitCode=2}
