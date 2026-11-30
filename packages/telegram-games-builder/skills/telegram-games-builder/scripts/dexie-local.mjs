import assert from 'node:assert/strict';
import {indexedDB,IDBKeyRange} from 'fake-indexeddb';
import {randomUUID} from 'node:crypto';
import fc from 'fast-check';
import {createSaveStore} from './dexie-save.mjs';
// Fake IndexedDB implements the API in Node; native browser and CloudStorage remain separate gates.
const name='meta-dexie-fixture-'+randomUUID(),open=()=>createSaveStore({name,indexedDB,IDBKeyRange});
let a=open(),b=open();const A='100000001',B='100000002',H='harmony',G='genie';
try{
 const legacy={rev:123,world:JSON.stringify({version:7,objects:[]}),earned:['seed'],used:[],spent:0};
 const storage={getItem:key=>{assert.equal(key,'meta_world_v1_'+A);return JSON.stringify(legacy)}};
 assert.deepEqual((await a.importLegacy(A,storage)).data,legacy);
 assert.equal((await a.importLegacy(A,storage)).version,1);
 assert.equal(await a.load(B,H),undefined);assert.equal(await a.load(A,G),undefined);
 await a.save(A,G,{cache:'genie'},0);assert.deepEqual((await a.load(A,H)).data,legacy);
 await assert.rejects(a.save(A,H,{bad:true},1,{guest:true}),/GUEST_READ_ONLY/);
 const racing=await Promise.allSettled([a.save(A,H,{edit:1},1),b.save(A,H,{edit:2},1)]);
 assert.equal(racing.filter(x=>x.status==='fulfilled').length,1);assert.equal(racing.filter(x=>x.status==='rejected'&&/SAVE_CONFLICT/.test(x.reason.message)).length,1);
 const first=await a.pending(A,H);assert.equal(first.version,2);
 await a.save(A,H,{edit:3},2);assert.equal(await a.acknowledge(A,H,2,null,'cloud-2'),false);
 assert.equal((await a.pending(A,H)).version,3);
 await assert.rejects(a.acceptRemote(A,H,{remote:true},3,null,'cloud-other'),/REMOTE_CONFLICT/);
 a.close();a=open();assert.deepEqual((await a.load(A,H)).data,{edit:3});assert.equal((await a.pending(A,H)).version,3);
 assert.equal(await a.acknowledge(A,H,3,null,'cloud-3'),true);assert.equal(await a.pending(A,H),undefined);
 assert.equal((await a.acceptRemote(A,H,{remote:true},3,'cloud-3','cloud-4')).version,4);
 await assert.rejects(a.acceptRemote(A,H,{stale:true},3,'cloud-3','cloud-old'),/REMOTE_CONFLICT/);
 await assert.rejects(a.acceptRemote(A,H,{different:true},4,'cloud-4','cloud-4'),/REMOTE_TAG_REUSED/);
 await assert.rejects(a.save(A,H,{huge:'x'.repeat(300000)},4),/SAVE_TOO_LARGE/);
 assert.equal((await a.load(A,H)).version,4);
 let index=200000000;
 await fc.assert(fc.asyncProperty(fc.array(fc.integer({min:0,max:1000}),{minLength:1,maxLength:8}),async values=>{
  const id=String(++index);let version=0;for(const value of values){const r=await a.save(id,H,{value},version);version++;assert.equal(r.version,version);assert.equal((await a.pending(id,H)).version,version);assert.equal((await a.load(id,H)).data.value,value);assert.equal(await a.load(id,G),undefined);}
 }),{numRuns:16,seed:120});
 console.log(JSON.stringify({status:'local_pass',engine:'dexie+fake-indexeddb+zod+fast-check',checks:['legacy migration','account/mode isolation','guest read-only','two connection CAS','stale ACK','remote conflict','reopen outbox','confirmed remote import','size limit','16 generated save sequences'],nativeBrowserVerified:false,cloudVerified:false,production:false}));
}finally{a.close();b.close();await a.db.delete();}
