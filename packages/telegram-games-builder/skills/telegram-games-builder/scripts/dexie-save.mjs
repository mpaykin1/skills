import Dexie from 'dexie';
import * as z from 'zod/mini';

// Local-only persistence. The old server remains authoritative for currency and Genie turns.
const accountSchema=z.string().check(z.regex(/^(?:browser|[1-9][0-9]{0,15})$/));
const modeSchema=z.enum(['harmony','genie']);
const versionSchema=z.int().check(z.nonnegative());
const tagSchema=z.nullable(z.string().check(z.minLength(1),z.maxLength(128)));
const payloadSchema=z.record(z.string(),z.json());
const MAX_BYTES=256*1024;
export const keyFor=(account,mode)=>JSON.stringify([accountSchema.parse(account),modeSchema.parse(mode)]);
function normalize(payload){
 const value=payloadSchema.parse(payload);
 const text=JSON.stringify(value);
 if(new TextEncoder().encode(text).byteLength>MAX_BYTES)throw Error('SAVE_TOO_LARGE');
 return JSON.parse(text);
}
function conflict(message='SAVE_CONFLICT'){throw Error(message)}
export function createSaveStore({name='meta-telegram-builder-v1',indexedDB,IDBKeyRange}={}){
 const db=new Dexie(name,indexedDB&&IDBKeyRange?{indexedDB,IDBKeyRange}:undefined);
 db.version(1).stores({worlds:'&key',outbox:'&key'});
 const worlds=db.table('worlds'),outbox=db.table('outbox');
 const load=(account,mode)=>worlds.get(keyFor(account,mode));
 const pending=(account,mode)=>outbox.get(keyFor(account,mode));
 async function save(account,mode,payload,expectedVersion,{guest=false}={}){
  if(guest)conflict('GUEST_READ_ONLY');
  const key=keyFor(account,mode), expected=versionSchema.parse(expectedVersion),data=normalize(payload);
  return db.transaction('rw',worlds,outbox,async()=>{
   const previous=await worlds.get(key);
   if((previous?.version??0)!==expected||expected>=Number.MAX_SAFE_INTEGER)conflict();
   const row={key,version:expected+1,remoteTag:previous?.remoteTag??null,data};
   await worlds.put(row);await outbox.put(row);return row;
  });
 }
 // Explicit migration of the existing per-account Harmony envelope. Never read the
 // unscoped Observer editor key or remove legacy localStorage on a failed import.
 async function importLegacy(account,storage){
  const key=keyFor(account,'harmony');
  const raw=storage.getItem('meta_world_v1_'+account);
  if(raw===null)return null;
  if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>MAX_BYTES)throw Error('SAVE_TOO_LARGE');
  const legacy=z.looseObject({rev:versionSchema,world:z.nullable(z.string()),earned:z.array(z.string()),used:z.array(z.string())}).parse(JSON.parse(raw));
  if(legacy.world!==null){const world=JSON.parse(legacy.world);if(world?.version!==7||!Array.isArray(world.objects))throw Error('INVALID_LEGACY_WORLD')}
  const data=normalize(legacy);
  return db.transaction('rw',worlds,outbox,async()=>{
   const current=await worlds.get(key);if(current)return current;
   const row={key,version:1,remoteTag:null,data};await worlds.add(row);await outbox.add(row);return row;
  });
 }
 // Acknowledgement is supplied ONLY by a confirmed successful cloud operation.
 // No Telegram CloudStorage request is made here. Stale ACK never clears newer work.
 async function acknowledge(account,mode,version,baseTag,newTag){
  const key=keyFor(account,mode);versionSchema.parse(version);tagSchema.parse(baseTag);z.string().check(z.minLength(1),z.maxLength(128)).parse(newTag);
  return db.transaction('rw',worlds,outbox,async()=>{
   const row=await worlds.get(key),queued=await outbox.get(key);
   if(!row||!queued||row.version!==version||queued.version!==version||row.remoteTag!==baseTag)return false;
   await worlds.put({...row,remoteTag:newTag});await outbox.delete(key);return true;
  });
 }
 // Import a confirmed remote snapshot only if no local write is pending and the
 // exact local generation and remote base observed before fetching still match.
 async function acceptRemote(account,mode,payload,expectedVersion,baseTag,newTag){
  const key=keyFor(account,mode),data=normalize(payload);versionSchema.parse(expectedVersion);tagSchema.parse(baseTag);z.string().check(z.minLength(1),z.maxLength(128)).parse(newTag);
  return db.transaction('rw',worlds,outbox,async()=>{
   const row=await worlds.get(key);
   if(await outbox.get(key)||(row?.version??0)!==expectedVersion||(row?.remoteTag??null)!==baseTag||expectedVersion>=Number.MAX_SAFE_INTEGER)conflict('REMOTE_CONFLICT');
   if(row&&row.remoteTag===newTag){if(JSON.stringify(row.data)!==JSON.stringify(data))conflict('REMOTE_TAG_REUSED');return row;}
   const next={key,version:expectedVersion+1,remoteTag:newTag,data};await worlds.put(next);return next;
  });
 }
 return {db,load,pending,save,importLegacy,acknowledge,acceptRemote,close:()=>db.close()};
}
