// Independent META implementation. Inspired by public Apache-2.0 Grok Build
// workflow journal/checkpoint concepts; no source code copied.
export const MAX_ENTRIES=4096, MAX_TEXT=2000000, SCHEMA="meta-control-journal/1";
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const record=o=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const fail=x=>{throw Error(x)};
const text=(v,max=2000)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const identifier=v=>typeof v==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(v);
const hex=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
export function canonical(value){
 let nodes=0;
 function go(v,d){
  if(++nodes>100000||d>32)fail("JSON depth/size limit");
  if(v===null||typeof v==="boolean"||typeof v==="string")return JSON.stringify(v);
  if(typeof v==="number"){if(!Number.isFinite(v))fail("Nonfinite JSON number");return JSON.stringify(v)}
  if(Array.isArray(v)){if(v.length>MAX_ENTRIES)fail("Array too large");return "["+v.map((x)=>go(x,d+1)).join(",")+"]"}
  if(!record(v))fail("Unsupported JSON value");
  const keys=Object.keys(v).sort();if(keys.length>256||keys.some(k=>["__proto__","prototype","constructor"].includes(k)))fail("Unsafe JSON key");
  return "{"+keys.map(k=>JSON.stringify(k)+":"+go(v[k],d+1)).join(",")+"}";
 }
 const out=go(value,0);if(out.length>MAX_TEXT)fail("Journal JSON cap");return out;
}
// Standard SHA-256, synchronous and byte-only for restricted file hosts.
export function sha256Bytes(input){
 if(!(input instanceof Uint8Array))fail("Expected bytes");
 const K=Uint32Array.from([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]); 
 const H=Uint32Array.from([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
 const n=Math.ceil((input.length+9)/64)*64,b=new Uint8Array(n);b.set(input);b[input.length]=128;const dv=new DataView(b.buffer),bits=input.length*8;dv.setUint32(n-8,Math.floor(bits/4294967296));dv.setUint32(n-4,bits>>>0);const w=new Uint32Array(64),ror=(x,s)=>(x>>>s)|(x<<(32-s));
 for(let i=0;i<n;i+=64){for(let j=0;j<16;j++)w[j]=dv.getUint32(i+4*j);for(let j=16;j<64;j++){const a=w[j-15],z=w[j-2];w[j]=(w[j-16]+(ror(a,7)^ror(a,18)^(a>>>3))+w[j-7]+(ror(z,17)^ror(z,19)^(z>>>10)))>>>0}
  let [a,c,d,e,f,g,h,k]=H;for(let j=0;j<64;j++){const t=(k+(ror(f,6)^ror(f,11)^ror(f,25))+((f&g)^(~f&h))+K[j]+w[j])>>>0,u=((ror(a,2)^ror(a,13)^ror(a,22))+((a&c)^(a&d)^(c&d)))>>>0;k=h;h=g;g=f;f=(e+t)>>>0;e=d;d=c;c=a;a=(t+u)>>>0}for(const [j,v]of [a,c,d,e,f,g,h,k].entries())H[j]=(H[j]+v)>>>0;
 }
 return Array.from(H,x=>x.toString(16).padStart(8,"0")).join("");
}
export const digest=x=>sha256Bytes(new TextEncoder().encode(canonical(x)));
const clone=x=>JSON.parse(canonical(x));
export const GATES=["provenance","native_landscape","native_portrait","source_nonregression","readback","art_acceptance","physical_device"];
const validStatus=new Set(["active","paused","complete","hold"]);
function checkArtifact(a){
 if(!record(a)||!identifier(a.id)||!text(a.name,150)||!hex(a.sha)||!Number.isSafeInteger(a.bytes)||a.bytes<0||!text(a.scope,300)||!["candidate","checkpoint","accepted"].includes(a.kind))fail("Invalid artifact");
 if(a.gates!==undefined){if(!record(a.gates))fail("Invalid gate map");for(const [k,v] of Object.entries(a.gates))if(!GATES.includes(k)||!["pass","hold","fail","unknown"].includes(v))fail("Invalid recorded gate")}
 if(a.proofSha!==undefined&&!hex(a.proofSha))fail("Invalid proof hash");return a;
}
function initial(seed){
 if(!record(seed)||seed.schema!=="meta-control-seed/1"||!Array.isArray(seed.projects)||seed.projects.length>128)fail("Invalid seed");
 const projects=Object.create(null);
 for(const x of seed.projects){if(!record(x)||!identifier(x.id)||!text(x.name,120)||!validStatus.has(x.status)||!Number.isInteger(x.priority)||x.priority<0||x.priority>999||own(projects,x.id))fail("Invalid project");
  const artifacts=Array.isArray(x.artifacts)?x.artifacts.map(checkArtifact):[];if(new Set(artifacts.map(a=>a.id)).size!==artifacts.length)fail("Duplicate artifact");
  if(x.current!==undefined&&!artifacts.some(a=>a.id===x.current))fail("Unknown current artifact");
  projects[x.id]={...clone(x),artifacts:clone(artifacts),current:x.current??null,stages:[],notes:[]}
 }
 return {projects};
}
function getProject(state,id){if(!identifier(id)||!own(state.projects,id))fail("Unknown project");return state.projects[id]}
function gatesPass(a,required){return Array.isArray(required)&&required.length>0&&required.every(k=>GATES.includes(k)&&a.gates?.[k]==="pass")&&hex(a.proofSha)}
function transition(state,type,p){
 if(!record(p))fail("Invalid payload");
 if(type==="project.create"){if(!identifier(p.project)||own(state.projects,p.project)||Object.keys(state.projects).length>=128||!text(p.name,120)||!text(p.goal,300)||!Number.isInteger(p.priority)||p.priority<0||p.priority>999)fail("Invalid or duplicate local project");state.projects[p.project]={id:p.project,name:p.name,priority:p.priority,status:"active",goal:p.goal,summary:"Новый локальный план; исполнения нет.",artifacts:[],current:null,skills:[],stages:[],notes:[]};return state}
 const project=getProject(state,p.project);
 switch(type){
 case "project.status":
  if(!["active","paused","hold"].includes(p.status)||!text(p.reason,300))fail("Invalid local status");
  if(project.status==="complete"||project.locked===true)fail("Owner-locked or completed project");
  if(project.stages.some(s=>s.status==="running"))fail("Reconcile in-flight stage first");project.status=p.status;project.notes.push({text:p.reason,kind:"status"});break;
 case "stage.begin":{
  if(project.status!=="active")fail("Project paused/held/completed");
  if(!identifier(p.stage)||!text(p.goal,300)||!hex(p.inputSha)||!Array.isArray(p.required)||new Set(p.required).size!==p.required.length||p.required.length===0||p.required.some(x=>!GATES.includes(x)))fail("Invalid stage");
  if(project.stages.some(s=>s.id===p.stage||s.status==="running"))fail("Duplicate or pending stage");
  project.stages.push({id:p.stage,goal:p.goal,inputSha:p.inputSha,required:clone(p.required),requestHash:digest(p),status:"running"});break;
 }
 case "stage.result":{
  const s=project.stages.find(x=>x.id===p.stage);if(!s||s.status!=="running"||p.requestHash!==s.requestHash||!["pass","hold","fail"].includes(p.status)||!text(p.summary,500))fail("Missing/mismatched stage");
  let a=null;if(p.artifact!==undefined){a=checkArtifact(p.artifact);if(project.artifacts.some(x=>x.id===a.id||x.sha===a.sha))fail("Duplicate artifact");if(a.kind==="accepted")fail("Acceptance requires separate explicit stage");}
  if(p.status==="pass"&&(!a||!gatesPass(a,s.required)))fail("Required evidence not present");
  if(a)project.artifacts.push(clone(a));s.status=p.status;s.summary=p.summary;s.artifact=a?.id??null;s.resultHash=digest(p);break;
 }
 case "artifact.select":{
  if(!text(p.reason,300)||project.stages.some(s=>s.status==="running"))fail("Pending stage or missing reason");
  const a=project.artifacts.find(x=>x.id===p.artifact);if(!a)fail("Unknown checkpoint");
  if(a.kind!=="accepted"&&a.kind!=="checkpoint")fail("Candidate not selectable as validated checkpoint");
  project.current=a.id;project.notes.push({kind:"select",text:p.reason,artifact:a.id});break;
 }
 case "artifact.accept":{
  if(project.stages.some(s=>s.status==="running")||!identifier(p.artifact)||!text(p.reason,300)||!Array.isArray(p.required)||new Set(p.required).size!==p.required.length)fail("Invalid acceptance");
  const a=project.artifacts.find(x=>x.id===p.artifact);if(!a||a.kind==="accepted"||!gatesPass(a,p.required)||!GATES.every(k=>p.required.includes(k)))fail("Full acceptance evidence absent");
  a.kind="accepted";project.current=a.id;project.notes.push({kind:"accept",text:p.reason,artifact:a.id});break;
 }
 case "project.note":
  if(!text(p.note,1000))fail("Invalid note");project.notes.push({kind:"note",text:p.note});break;
 default:fail("Unknown event type");
 }
 return state;
}
export function makeJournal(seed){initial(seed);return {schema:SCHEMA,seed:clone(seed),seedHash:digest(seed),entries:[]}}
export function replay(j){
 if(!record(j)||j.schema!==SCHEMA||digest(j.seed)!==j.seedHash||!Array.isArray(j.entries)||j.entries.length>MAX_ENTRIES)fail("Invalid journal header");
 let state=initial(j.seed),prev=j.seedHash;
 for(let i=0;i<j.entries.length;i++){
  const e=j.entries[i];if(!record(e))fail("Bad journal entry");const {hash,...body}=e;
  if(e.seq!==i+1||e.prev!==prev||e.requestHash!==digest({type:e.type,payload:e.payload})||hash!==digest(body)||!text(e.at,50)||!Number.isFinite(Date.parse(e.at)))fail("Broken journal chain at "+(i+1));
  state=transition(state,e.type,e.payload);prev=hash;
 }
 return {state,head:prev,seq:j.entries.length};
}
export function append(j,type,payload,at=new Date().toISOString()){
 const {state,head,seq}=replay(j);if(seq>=MAX_ENTRIES)fail("Journal full");const p=clone(payload);transition(state,type,p);
 const body={seq:seq+1,prev:head,at,type,payload:p,requestHash:digest({type,payload:p})};const entry={...body,hash:digest(body)};
 const out={...clone(j),entries:[...clone(j.entries),entry]};replay(out);return out;
}
export function approval(j,projectId,stageId){
 const {state}=replay(j),p=getProject(state,projectId),s=p.stages.find(x=>x.id===stageId);
 return {ok:!!s&&s.status==="pass",status:s?.status??"missing",project:projectId,stage:stageId,artifact:s?.artifact??null,scope:"recorded evidence only"};
}

// Stable project-ID plan decisions. Observations and imported histories never
// overwrite this ledger. A locked owner stop must be reopened outside this UI
// by a new verified owner instruction, not a snapshot or a local click.
export const DECISION_SCHEMA="meta-control-decisions/1";
export const DECISION_KEY="meta-control-center:project-decisions:v1";
const decisionBody=entries=>({schema:DECISION_SCHEMA,entries:clone(entries)});
function sealDecisions(entries){const body=decisionBody(entries);return {...body,hash:digest(body)}}
export function emptyDecisions(){return sealDecisions({})}
export function validateDecisions(value){
 if(!record(value)||value.schema!==DECISION_SCHEMA||!record(value.entries)||Object.keys(value.entries).length>128||!hex(value.hash)||digest(decisionBody(value.entries))!==value.hash)fail("Invalid decision ledger");
 for(const [id,e]of Object.entries(value.entries)){
  if(!identifier(id)||!record(e)||!["active","paused","hold"].includes(e.status)||typeof e.locked!=="boolean"||!["owner-lock","local-plan"].includes(e.source)||!text(e.reason,300)||!Number.isFinite(Date.parse(e.at))||e.locked!==(e.source==="owner-lock")||e.locked&&e.status==="active")fail("Invalid decision entry");
 }
 return clone(value);
}
export function mergeSeedDecisions(seed,previous=emptyDecisions()){
 initial(seed);const v=validateDecisions(previous),entries=v.entries;
 for(const p of seed.projects){
  if(p.locked===true){
   if(!["paused","hold"].includes(p.status))fail("Owner lock contradicts active snapshot");
   if(!entries[p.id]?.locked){
    entries[p.id]={status:p.status,locked:true,source:"owner-lock",reason:text(p.goal,300)?p.goal:"Остановлено владельцем",at:Number.isFinite(Date.parse(seed.capturedAt))?seed.capturedAt:new Date(0).toISOString()};
   }
  }
 }
 return sealDecisions(entries)
}
export function setLocalDecision(previous,project,status,reason,at=new Date().toISOString()){
 const v=validateDecisions(previous),entries=v.entries;
 if(!identifier(project)||!["active","paused","hold"].includes(status)||!text(reason,300)||!Number.isFinite(Date.parse(at)))fail("Invalid local decision");
 if(entries[project]?.locked)fail("Owner stop cannot be reopened in this panel");
 entries[project]={status,locked:false,source:"local-plan",reason,at};return sealDecisions(entries)
}
export function projectDecision(project,ledger){
 const v=validateDecisions(ledger),e=v.entries[project.id]??null;
 return {status:e?.status??project.status,locked:project.locked===true||e?.locked===true,decision:e,snapshotStatus:project.status}
}
export function migrateR1Decisions(seeds,journals){
 let out=emptyDecisions();
 for(const seed of seeds)out=mergeSeedDecisions(seed,out);
 const valid=[];
 for(const j of journals){replay(j);out=mergeSeedDecisions(j.seed,out);for(const e of j.entries)if(e.type==="project.status")valid.push(e)}
 valid.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.seq-b.seq||a.hash.localeCompare(b.hash));
 for(const e of valid){const p=e.payload;if(!out.entries[p.project]?.locked)out=setLocalDecision(out,p.project,p.status,p.reason,e.at)}
 return out
}
export function inspectJournalHistory(current,imported){
 const a=replay(current),b=replay(imported);
 return {head:b.head,seq:b.seq,seedHash:imported.seedHash,capturedAt:imported.seed.capturedAt??null,entries:clone(imported.entries),sameSnapshot:current.seedHash===imported.seedHash,currentHead:a.head,readOnly:true}
}
