import {createSaveStore} from './dexie-save.mjs';
import {z} from 'zod';
// A per-account local journal, not an additional cloud writer or economy authority.
const snapshotSchema=z.object({rev:z.number().int().nonnegative().safe(),world:z.string().nullable(),earned:z.array(z.string()),used:z.array(z.string())}).passthrough();
const normalize=value=>{
 const copy=snapshotSchema.parse(JSON.parse(JSON.stringify(value)));
 if(copy.world!==null){const w=JSON.parse(copy.world);if(w?.version!==7||!Array.isArray(w.objects))throw Error('INVALID_HARMONY_WORLD');}
 return copy;
};
const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):value;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
export function createHarmonyJournal(account,store=createSaveStore()){
 const mode='harmony';let tail=Promise.resolve();
 function serialize(work){const next=tail.then(work,work);tail=next.catch(()=>{});return next;}
 async function merge(value,{hydrate=false}={}){
  const data=normalize(value),previous=await store.load(account,mode);
  if(!previous){if(data.rev===0&&data.world===null&&data.earned.length===0&&data.used.length===0)return data;return (await store.save(account,mode,data,0)).data;}
  const saved=normalize(previous.data);
  if(saved.rev>data.rev){if(hydrate)return saved;throw Error('JOURNAL_STALE');}
  if(saved.rev===data.rev){if(!same(saved,data))throw Error('JOURNAL_CONFLICT');return saved;}
  return (await store.save(account,mode,data,previous.version)).data;
 }
 return {restore:value=>serialize(()=>merge(value,{hydrate:true})),persist:value=>{const copy=normalize(value);return serialize(()=>merge(copy));},flush:()=>tail,close:()=>store.close()};
}
