import {z} from 'zod';
import {keyFor} from './dexie-save.mjs';
const tag=z.string().min(1).max(128);
const receipt=z.object({account:z.string(),mode:z.enum(['harmony','genie']),version:z.number().int().positive().safe(),baseTag:tag.nullable(),newTag:tag});
// send is an injected, authenticated transport. No invented production endpoint.
// A call is explicit; never retry an ambiguous remote commit automatically.
export function createOutboxSync(store,send,diagnostics=null){
 const busy=new Set();
 const sync=async(account,mode)=>{
  const key=keyFor(account,mode);
  if(busy.has(key))return {status:'busy'};
  busy.add(key);
  try{
   const row=await store.pending(account,mode);
   if(!row)return {status:'empty'};
   let ack;
   try{ack=receipt.parse(await send({account,mode,version:row.version,baseTag:row.remoteTag,data:row.data}));}
   catch{return {status:'retained',version:row.version};}
   if(ack.account!==account||ack.mode!==mode||ack.version!==row.version||ack.baseTag!==row.remoteTag||ack.newTag===row.remoteTag)return {status:'retained',version:row.version};
   return {status:await store.acknowledge(account,mode,row.version,row.remoteTag,ack.newTag)?'synced':'stale',version:row.version};
  }finally{busy.delete(key);}
 };
 return (account,mode)=>diagnostics?diagnostics.measure('save.sync',()=>sync(account,mode),r=>r.status):sync(account,mode);
}
