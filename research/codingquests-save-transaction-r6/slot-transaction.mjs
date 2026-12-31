// Original META adaptation of MIT CodingQuests SaveManager slot/persist/version pattern.
// Single in-process writer. Storage must provide atomic replacement per key (e.g. localStorage).
// SHA-256 is an integrity checksum, not authentication. No cross-tab locking or browser claim.
const FORMAT=1,MAX_REV=1_000_000_000,MAX_BYTES=131072,MAX_SAFE=Number.MAX_SAFE_INTEGER,enc=new TextEncoder();
const bytes=s=>enc.encode(s).length;
const integer=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const unsafe=new Set(['__proto__','prototype','constructor']);
const defaultDigest=async s=>{if(!globalThis.crypto?.subtle)throw Error('SHA unavailable');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))),v=>v.toString(16).padStart(2,'0')).join('');};
function safe(x,depth,count){
 if(++count.n>4096||depth>10)return false;
 if(x===null||typeof x==='boolean')return true;
 if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<=MAX_SAFE;
 if(typeof x==='string')return bytes(x)<=4096;
 if(Array.isArray(x)){if(Object.keys(x).length!==x.length||Object.getOwnPropertySymbols(x).length)return false;for(let i=0;i<x.length;i++){const d=Object.getOwnPropertyDescriptor(x,String(i));if(!d||!('value'in d)||!safe(d.value,depth+1,count))return false;}return true;}
 if(!plain(x)||Object.getOwnPropertySymbols(x).length)return false;
 for(const [k,d] of Object.entries(Object.getOwnPropertyDescriptors(x))){if(!d.enumerable||!('value'in d)||unsafe.has(k)||bytes(k)>256||!safe(d.value,depth+1,count))return false;}
 return true;
}
function stateValid(x){if(!plain(x)||!safe(x,0,{n:0}))return false;const r=Object.hasOwn(x,"removed_nodes")?x.removed_nodes:[];return Array.isArray(r)&&r.length<=1024&&r.every(v=>typeof v==='string'&&v.length>0&&bytes(v)<=256)&&new Set(r).size===r.length;}
const slotValid=s=>integer(s,1,9999);
export async function decodeSlot(raw,slot,digest=defaultDigest){
 if(typeof raw!=='string'||bytes(raw)>MAX_BYTES||!slotValid(slot))return null;
 try{
  const a=JSON.parse(raw);if(!plain(a)||Object.keys(a).length!==4||a.format!==FORMAT||!integer(a.revision,1,MAX_REV)||typeof a.payload!=='string'||typeof a.sha256!=='string'||a.sha256.length!==64||await digest(a.payload)!==a.sha256)return null;
  const d=JSON.parse(a.payload);if(!plain(d)||Object.keys(d).length!==7||d.version!==FORMAT||d.slot!==slot||d.revision!==a.revision||!integer(d.created_unix,0,MAX_SAFE)||!integer(d.updated_unix,d.created_unix,MAX_SAFE)||typeof d.summary!=='string'||bytes(d.summary)>512||!stateValid(d.state))return null;
  return {revision:a.revision,data:d,digest:a.sha256};
 }catch{return null;}
}
export function createSlotStore(storage,{prefix='meta.r6.save',digest=defaultDigest}={}){
 if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||typeof prefix!=='string'||!prefix||prefix.length>128)throw Error('atomic slot adapter required');
 let busy=false;const key=(slot,gen)=>prefix+'.'+slot+'.'+gen;
 async function read(slot,gen){let raw=storage.getItem(key(slot,gen));if(raw===null||raw===undefined)return {present:false,valid:false};const d=await decodeSlot(raw,slot,digest);return d?{...d,gen,present:true,valid:true}:{present:true,valid:false};}
 async function inspect(slot){if(!slotValid(slot))return {ok:false,reason:'invalid_slot'};try{
  const a=await read(slot,'a'),b=await read(slot,'b'),invalid=+(a.present&&!a.valid)+ +(b.present&&!b.valid);
  if(!a.valid&&!b.valid)return {ok:false,reason:invalid?'corrupt':'empty',invalid};
  if(a.valid&&b.valid){const delta=Math.abs(a.revision-b.revision);if((delta===0&&a.digest!==b.digest)||delta>1)return{ok:false,reason:'revision_conflict',invalid};}
  const best=a.valid&&(!b.valid||a.revision>=b.revision)?a:b;
  return {ok:true,revision:best.revision,data:best.data,active:best.gen,recovered:invalid>0,invalid};
 }catch{return {ok:false,reason:'storage_error'};}}
 async function commit(slot,state,summary,expected,now){
  if(busy)return{ok:false,reason:'busy'};busy=true;
  try{
   if(!slotValid(slot)||!stateValid(state)||typeof summary!=='string'||bytes(summary)>512||!integer(expected,0,MAX_REV-1)||!integer(now,0,MAX_SAFE))return{ok:false,reason:'invalid_input'};
   // Freeze safe data before awaiting I/O so caller mutations cannot tear the snapshot.
   const snapshot=JSON.parse(JSON.stringify(state)),prior=await inspect(slot);
   if(!prior.ok&&prior.reason!=='empty')return{ok:false,reason:prior.reason};
   const rev=prior.revision??0;if(rev!==expected)return{ok:false,reason:'revision_cas'};
   const created=prior.ok?prior.data.created_unix:now;if(now<created||(prior.ok&&now<prior.data.updated_unix))return{ok:false,reason:'nonmonotonic_timestamp'};
   const payload=JSON.stringify({version:FORMAT,slot,revision:rev+1,created_unix:created,updated_unix:now,summary,state:snapshot}),checksum=await digest(payload),raw=JSON.stringify({format:FORMAT,revision:rev+1,payload,sha256:checksum});
   if(!await decodeSlot(raw,slot,digest))return{ok:false,reason:'payload_limit'};
   const gen=prior.active==='a'?'b':'a';
   try{storage.setItem(key(slot,gen),raw);}catch{
    // If an injected adapter throws after publication, report committed only on exact readback.
    const after=await read(slot,gen).catch(()=>({valid:false}));
    if(after.valid&&after.revision===rev+1&&after.digest===checksum)return{ok:true,revision:rev+1,active:gen,recovered_after_publication:true};
    return{ok:false,reason:'publish_write'};
   }
   const after=await read(slot,gen).catch(()=>({valid:false}));
   if(!after.valid||after.revision!==rev+1||after.digest!==checksum)return{ok:false,reason:'publication_unverified'};
   return{ok:true,revision:rev+1,active:gen};
  }catch{return{ok:false,reason:'invalid_input_or_integrity'};}finally{busy=false;}
 }
 return Object.freeze({inspect,commit,key});
}
