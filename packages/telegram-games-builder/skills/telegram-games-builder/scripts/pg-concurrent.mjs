import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {PostgreSqlContainer} from '@testcontainers/postgresql';
import pg from 'pg';
import fc from 'fast-check';
import {z} from 'zod';
import {indexedDB,IDBKeyRange} from 'fake-indexeddb';
import {createSaveStore} from './dexie-save.mjs';
import {createOutboxSync} from './sync-outbox.mjs';
const root=realpathSync(process.argv[2]||'.'),sha=process.argv[3];
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
assert.match(sha||'',/^[a-f0-9]{40}$/);assert.equal(git('rev-parse','HEAD'),sha);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
assert.match(git('config','--get','remote.origin.url'),/^(https:\/\/github\.com\/|git@github\.com:)mpaykin1\/World_server(?:\.git)?$/i);
const checks=[];const image='postgres:16.11-alpine';let container,admin,clients=[],store;
const schema=z.object({account:z.object({id:z.string(),crystals:z.number().int().min(0).max(1000000)}).passthrough(),assets:z.array(z.object({id:z.string().uuid(),kind:z.string()})),offers:z.array(z.unknown()),island:z.object({revision:z.number().int().positive(),objects:z.array(z.unknown()),share_code:z.string().uuid().nullable()}).nullable()});
async function action(c,id,op,data={},req=randomUUID()){const r=await c.query('select public.mgw_action($1::bigint,$2::uuid,$3::text,$4::jsonb) as value',[String(id),req,op,JSON.stringify(data)]);return r.rows[0].value;}
const state=async(c,id)=>schema.parse(await action(c,id,'state'));
const resultCount=(r)=>r.filter(x=>x.status==='fulfilled').length;
function one(r,error){assert.equal(resultCount(r),1);assert.equal(r.filter(x=>x.status==='rejected').length,1);assert.match(r.find(x=>x.status==='rejected').reason.message,error);return r.find(x=>x.status==='fulfilled').value;}
try{
 container=await new PostgreSqlContainer(image).withDatabase('meta_fixture').withUsername('meta_admin').withPassword(randomUUID()).withStartupTimeout(120000).start();
 const config={connectionString:container.getConnectionUri(),connectionTimeoutMillis:5000,statement_timeout:12000,lock_timeout:10000};
 admin=new pg.Client(config);await admin.connect();
 await admin.query('create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;');
 await admin.query(readFileSync(join(root,'lib/meta-personal-world-schema.sql'),'utf8'));checks.push('canonical migration');
 for(let i=0;i<3;i++){const c=new pg.Client(config);await c.connect();clients.push(c);await c.query('set role service_role');}
 const [a,b,c]=clients;const pids=await Promise.all(clients.map(async x=>(await x.query('select pg_backend_pid() as pid')).rows[0].pid));assert.equal(new Set(pids).size,3);checks.push('three independent backend sessions');
 for(const role of ['anon','authenticated']){await admin.query('set role '+role);try{await assert.rejects(()=>action(admin,100,'state'),e=>e.code==='42501');}finally{await admin.query('reset role');}}checks.push('RPC role isolation');
 // Force actual overlapping transactions: first RPC holds xact lock, second must wait.
 const request=randomUUID();await a.query('begin');const bought=await action(a,101,'buy',{kind:'granary'},request);
 const second=action(b,101,'buy',{kind:'granary'},request);second.catch(()=>{});
 try{let blocked=false;for(let i=0;i<100;i++){const r=await admin.query('select pg_blocking_pids($1) as blockers',[pids[1]]);if(r.rows[0].blockers.includes(pids[0])){blocked=true;break;}await sleep(30);}assert.equal(blocked,true,'Expected real advisory lock contention');}finally{await a.query('commit');}
 assert.deepEqual(await second,bought);assert.equal((await state(a,101)).account.crystals,80);assert.equal((await state(a,101)).assets.length,1);
 await assert.rejects(()=>action(b,101,'buy',{kind:'school'},request),/REQUEST_REUSED/);checks.push('overlapping duplicate purchase and payload binding');
 const spend=await Promise.allSettled([a,b,c].map(x=>action(x,102,'buy',{kind:'monastery'})));assert.equal(resultCount(spend),2);assert.match(spend.find(x=>x.status==='rejected').reason.message,/INSUFFICIENT_CRYSTALS/);assert.equal((await state(a,102)).account.crystals,20);assert.equal((await state(a,102)).assets.length,2);checks.push('concurrent spend cannot overdraw');
 one(await Promise.allSettled([action(a,103,'daily'),action(b,103,'daily')]),/DAILY_ALREADY_CLAIMED/);assert.equal((await state(a,103)).account.crystals,110);checks.push('daily reward once under contention');
 await state(a,104);const offer=await action(a,101,'offer',{buyer:'104',asset_id:bought.asset_id,price:35});
 one(await Promise.allSettled([action(a,104,'accept',{offer_id:offer.offer_id}),action(b,104,'accept',{offer_id:offer.offer_id})]),/OFFER_NOT_OPEN/);
 assert.equal((await state(a,101)).account.crystals,115);assert.equal((await state(b,104)).account.crystals,65);assert.equal((await state(c,104)).assets[0].id,bought.asset_id);assert.equal((await state(a,101)).assets.length,0);checks.push('double acceptance prevented; conserved balances');
 const offer2=await action(a,104,'offer',{buyer:'101',asset_id:bought.asset_id,price:20});const race=await Promise.allSettled([action(a,101,'accept',{offer_id:offer2.offer_id}),action(b,104,'cancel',{offer_id:offer2.offer_id})]);one(race,/OFFER_NOT_OPEN/);
 const seller=await state(a,104),buyer=await state(b,101);assert.equal(seller.account.crystals+buyer.account.crystals,180);assert.equal(seller.assets.length+buyer.assets.length,1);checks.push('accept versus cancel preserves ownership');
 await action(a,105,'save',{revision:0,objects:[]});const objects1=[{kind:'granary',x:1}],objects2=[{kind:'school',x:2}];one(await Promise.allSettled([action(a,105,'save',{revision:1,objects:objects1}),action(b,105,'save',{revision:1,objects:objects2})]),/WORLD_CONFLICT/);const winner=await state(c,105);assert.equal(winner.island.revision,2);assert.ok([objects1,objects2].some(o=>isDeepStrictEqual(o,winner.island.objects)));checks.push('concurrent island revisions');
 // Real SQL + actual Dexie outbox: injected fixture transport, no production endpoint.
 store=createSaveStore({name:'meta-pg-'+randomUUID(),indexedDB,IDBKeyRange});const id='106';const local={objects:[{kind:'guild',x:4}]};await store.save(id,'harmony',local,0);
 const send=async p=>{const result=await action(a,p.account,'save',{revision:Number(p.baseTag||0),objects:p.data.objects});return {account:p.account,mode:p.mode,version:p.version,baseTag:p.baseTag,newTag:String(result.revision)};};
 const lost=createOutboxSync(store,async p=>{await send(p);throw Error('FIXTURE_LOST_RESPONSE');});assert.equal((await lost(id,'harmony')).status,'retained');assert.equal((await store.pending(id,'harmony')).version,1);
 const remote=await state(b,id);assert.deepEqual(remote.island.objects,local.objects);assert.equal(await store.acknowledge(id,'harmony',1,null,String(remote.island.revision)),true);
 await store.save(id,'harmony',{objects:[]},1);assert.equal((await createOutboxSync(store,send)(id,'harmony')).status,'synced');assert.equal((await state(c,id)).island.revision,2);assert.equal(await store.pending(id,'harmony'),undefined);checks.push('Dexie outbox lost response and reconciled SQL revision');
 let actor=1000;await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom('granary','school','monastery','guild'),{minLength:2,maxLength:6}),async kinds=>{const id=++actor,cost={granary:20,school:30,monastery:40,guild:25};const r=await Promise.allSettled(kinds.map((kind,i)=>action(clients[i%3],id,'buy',{kind})));const paid=r.reduce((n,x,i)=>n+(x.status==='fulfilled'?cost[kinds[i]]:0),0);for(const x of r.filter(x=>x.status==='rejected'))assert.match(x.reason.message,/INSUFFICIENT_CRYSTALS/);const s=await state(a,id);assert.equal(s.account.crystals,100-paid);assert.equal(s.assets.length,resultCount(r));}),{numRuns:12,seed:648});checks.push('12 generated concurrent purchase sequences');
 console.log(JSON.stringify({status:'local_pass',engine:'testcontainers+postgres+pg+dexie+zod+fast-check',repo:'mpaykin1/World_server',pr:648,sha,image,checks,connections:3,production:false,accepted:false}));
}finally{if(store){store.close();await store.db.delete();}await Promise.allSettled(clients.map(x=>x.end()));if(admin)await admin.end();if(container)await container.stop();}
