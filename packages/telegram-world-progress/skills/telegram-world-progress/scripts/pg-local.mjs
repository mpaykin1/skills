import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import fc from 'fast-check';
import { z } from 'zod';
const [rootArg,sha]=process.argv.slice(2);
if(!rootArg||!/^[a-f0-9]{40}$/.test(sha||''))throw Error('Usage: pg-local.mjs checkout exact-sha');
const root=resolve(rootArg);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const db=new PGlite();
const checks=[];
const costs={granary:20,school:30,monastery:40,guild:25};
const uuid=z.string().uuid();
const stateSchema=z.object({account:z.object({id:z.string(),crystals:z.number().int().min(0).max(1000000)}).passthrough(),assets:z.array(z.object({id:uuid,kind:z.enum(['granary','school','monastery','guild'])})),offers:z.array(z.unknown()),island:z.union([z.null(),z.object({revision:z.number().int().positive(),objects:z.array(z.unknown()),share_code:uuid.nullable()})])});
async function action(actor,op,data={},request=randomUUID()){
 const r=await db.query('select public.mgw_action($1::bigint,$2::uuid,$3::text,$4::jsonb) as value',[String(actor),request,op,JSON.stringify(data)]);
 return r.rows[0].value;
}
const state=async actor=>stateSchema.parse(await action(actor,'state'));
const reject=(actor,op,data,code,request)=>assert.rejects(()=>action(actor,op,data,request),e=>String(e.message).includes(code));
try{
 await db.exec('create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;');
 await db.exec(readFileSync(resolve(root,'lib/meta-personal-world-schema.sql'),'utf8'));
 checks.push('canonical migration');
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);
  try{await assert.rejects(()=>action(101,'state'),e=>e.code==='42501');await assert.rejects(()=>db.query('select * from public.mgw_accounts'),e=>e.code==='42501');}finally{await db.exec('reset role');}
 }
 await db.exec('set role service_role');checks.push('role isolation');
 assert.equal((await state(101)).account.crystals,100);assert.equal((await state(102)).account.crystals,100);
 const req=randomUUID(), buy=await action(101,'buy',{kind:'granary'},req);uuid.parse(buy.asset_id);
 assert.deepEqual(await action(101,'buy',{kind:'granary'},req),buy);
 assert.equal((await state(101)).account.crystals,80);assert.equal((await state(101)).assets.length,1);assert.equal((await state(102)).assets.length,0);
 await reject(101,'buy',{kind:'school'},'REQUEST_REUSED',req);await reject(101,'daily',{},'REQUEST_REUSED',req);
 checks.push('purchase replay and payload binding');
 const daily=randomUUID();await action(101,'daily',{},daily);await action(101,'daily',{},daily);await reject(101,'daily',{},'DAILY_ALREADY_CLAIMED');assert.equal((await state(101)).account.crystals,90);checks.push('daily once');
 await reject(102,'offer',{buyer:'101',asset_id:buy.asset_id,price:10},'NOT_OWNER');
 const offer=await action(101,'offer',{buyer:'102',asset_id:buy.asset_id,price:35});uuid.parse(offer.offer_id);
 await reject(103,'accept',{offer_id:offer.offer_id},'OFFER_NOT_OPEN');
 await assert.rejects(()=>action(101,'offer',{buyer:'102',asset_id:buy.asset_id,price:10}),e=>e.code==='23505');
 const tr=randomUUID(), trans=await action(102,'accept',{offer_id:offer.offer_id},tr);assert.deepEqual(await action(102,'accept',{offer_id:offer.offer_id},tr),trans);
 assert.equal((await state(101)).account.crystals,125);assert.equal((await state(102)).account.crystals,65);assert.equal((await state(101)).assets.length,0);assert.equal((await state(102)).assets[0].id,buy.asset_id);
 await reject(102,'accept',{offer_id:offer.offer_id},'OFFER_NOT_OPEN');checks.push('authorized atomic trade and replay');
 const exp=await action(102,'offer',{buyer:'101',asset_id:buy.asset_id,price:1000});
 await reject(101,'accept',{offer_id:exp.offer_id},'INSUFFICIENT_CRYSTALS');assert.equal((await state(101)).account.crystals,125);assert.equal((await state(102)).account.crystals,65);assert.equal((await state(102)).assets[0].id,buy.asset_id);
 await action(102,'cancel',{offer_id:exp.offer_id});checks.push('failed trade rollback and cancellation');
 const obj=[{kind:'granary',x:8,y:2,z:8}];const first=await action(101,'save',{revision:0,objects:obj});assert.equal(first.revision,1);
 await reject(101,'save',{revision:0,objects:[]},'WORLD_CONFLICT');assert.deepEqual((await state(101)).island.objects,obj);assert.equal((await state(102)).island,null);
 const second=await action(101,'save',{revision:1,objects:[]});assert.equal(second.revision,2);await reject(101,'save',{revision:1,objects:obj},'WORLD_CONFLICT');checks.push('revision conflict and owner isolation');
 const published=await action(101,'publish');uuid.parse(published.share_code);assert.equal((await action(102,'visit',{share_code:published.share_code})).revision,2);await action(101,'unpublish');await reject(102,'visit',{share_code:published.share_code},'WORLD_NOT_FOUND');checks.push('revocable island link');
 let seq=1000;
 await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom(...Object.keys(costs)),{minLength:1,maxLength:9}),async kinds=>{
  const actor=++seq;let balance=100,count=0;
  for(const kind of kinds){const id=randomUUID();if(balance>=costs[kind]){const receipt=await action(actor,'buy',{kind},id);assert.deepEqual(await action(actor,'buy',{kind},id),receipt);balance-=costs[kind];count++;}else await reject(actor,'buy',{kind},'INSUFFICIENT_CRYSTALS',id);const s=await state(actor);assert.equal(s.account.crystals,balance);assert.equal(s.assets.length,count);}
 }),{numRuns:24,seed:648});checks.push('24 generated purchase sequences');
 console.log(JSON.stringify({repo:'mpaykin1/World_server',pr:648,sha,engine:'pglite',status:'local_pass',checks,accepted:false,cloudVerified:false,multiConnectionVerified:false}));
}finally{await db.close();}
