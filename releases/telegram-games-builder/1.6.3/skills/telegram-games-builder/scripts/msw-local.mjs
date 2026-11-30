import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {http,HttpResponse} from 'msw';
import {setupServer} from 'msw/node';
import {indexedDB,IDBKeyRange} from 'fake-indexeddb';
import fc from 'fast-check';
import {createSaveStore} from './dexie-save.mjs';
import {createOutboxSync} from './sync-outbox.mjs';
import {createTelegramTransport} from './grammy-transport.mjs';
const endpoint='https://meta-save-fixture.invalid/snapshot';
const token='123456:LOCAL_FIXTURE_NOT_A_REAL_SECRET';
const telegram='https://api.telegram.org/bot'+token+'/sendMessage';
let network='ok',tgMode='ok',calls=0,tgCalls=0,hold,entered;
let acknowledgeDelay=null;
const server=setupServer(
 http.post(endpoint,async({request})=>{
  calls++;const body=await request.json();
  if(network==='offline')return HttpResponse.error();
  if(network==='429')return HttpResponse.json({error:'limited'},{status:429,headers:{'Retry-After':'2'}});
  if(network==='503')return HttpResponse.json({error:'unavailable'},{status:503});
  if(network==='409')return HttpResponse.json({error:'conflict'},{status:409});
  if(network==='invalid')return HttpResponse.json({version:'bad'});
  if(network==='wrong')return HttpResponse.json({account:body.account,mode:body.mode,version:body.version+1,baseTag:body.baseTag,newTag:'wrong'});
  if(acknowledgeDelay){entered();await acknowledgeDelay;}
  return HttpResponse.json({account:body.account,mode:body.mode,version:body.version,baseTag:body.baseTag,newTag:'fixture-'+body.version});
 }),
 http.post(/^https:\/\/api\.telegram\.org\/bot123456:LOCAL_FIXTURE_NOT_A_REAL_SECRET\/sendMessage$/,async({request})=>{
  tgCalls++;const body=await request.json();assert.equal(body.chat_id,'100000001');
  if(tgMode==='offline')return HttpResponse.error();
  if(tgMode==='429')return HttpResponse.json({ok:false,error_code:429,description:'fixture',parameters:{retry_after:42}},{status:429});
  return HttpResponse.json({ok:true,result:{message_id:1}});
 })
);
server.listen({onUnhandledRequest:'error'});
const store=createSaveStore({name:'meta-msw-'+randomUUID(),indexedDB,IDBKeyRange});
const send=async body=>{const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw Error('HTTP '+response.status);return response.json();};
const sync=createOutboxSync(store,send),A='100000001',H='harmony';
try{
 await store.save(A,H,{island:1},0);
 for(const mode of ['offline','429','503','409','invalid','wrong']){
  network=mode;const before=calls;assert.equal((await sync(A,H)).status,'retained');assert.equal(calls,before+1);assert.equal((await store.pending(A,H)).version,1);
 }
 network='ok';assert.equal((await sync(A,H)).status,'synced');assert.equal(await store.pending(A,H),undefined);
 await store.save(A,H,{island:2},1);
 const started=new Promise(r=>{entered=r});acknowledgeDelay=new Promise(r=>{hold=r});
 const old=sync(A,H);await started;assert.equal((await sync(A,H)).status,'busy');
 await store.save(A,H,{island:3},2);hold();assert.equal((await old).status,'stale');acknowledgeDelay=null;
 assert.equal((await store.pending(A,H)).version,3);assert.equal((await sync(A,H)).status,'synced');assert.deepEqual((await store.load(A,H)).data,{island:3});
 const tg=createTelegramTransport(token,globalThis.fetch);
 const request=()=>tg(telegram,{method:'POST',body:JSON.stringify({chat_id:A,text:'fixture'})});
 tgMode='429';const limited=await request();assert.equal(limited.status,429);assert.equal((await limited.json()).parameters.retry_after,42);assert.equal(tgCalls,1);
 tgMode='offline';await assert.rejects(request(),/Telegram transport unavailable/);assert.equal(tgCalls,2);
 tgMode='ok';assert.equal((await request()).status,200);assert.equal(tgCalls,3);
 let i=300000000;
 await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom('offline','429','503','409','invalid','wrong','ok'),{minLength:1,maxLength:6}),async modes=>{
  const account=String(++i);let version=0;
  for(const mode of modes){await store.save(account,H,{version:++version},version-1);network=mode;const result=await sync(account,H);assert.equal(result.status,mode==='ok'?'synced':'retained');assert.equal((await store.load(account,H)).version,version);assert.equal((await store.pending(account,H))?.version,mode==='ok'?undefined:version);}
 }),{numRuns:20,seed:130});
 console.log(JSON.stringify({status:'local_pass',engine:'msw+grammy+dexie+zod+fast-check',checks:['offline','429','503','409','invalid receipt','wrong version','recovery','single in-flight','stale response','Telegram 429','Telegram offline','20 generated sequences'],nativeBrowserVerified:false,cloudVerified:false,production:false}));
}finally{server.close();store.close();await store.db.delete();}
