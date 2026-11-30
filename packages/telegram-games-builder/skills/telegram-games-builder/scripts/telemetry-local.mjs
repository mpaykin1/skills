import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {http,HttpResponse} from 'msw';
import {setupServer} from 'msw/node';
import {indexedDB,IDBKeyRange} from 'fake-indexeddb';
import {createDiagnostics} from './telemetry.mjs';
import {createSaveStore} from './dexie-save.mjs';
import {createOutboxSync} from './sync-outbox.mjs';
import {createTelegramTransport} from './grammy-transport.mjs';
import {choose} from './graph-plan.mjs';
const [root,sha]=process.argv.slice(2);assert.match(sha||'',/^[a-f0-9]{40}$/);assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),sha);
const plan=JSON.parse(readFileSync(join(root,'TELEGRAM_META_GAMES_PLAN.json'),'utf8'));
const diag=createDiagnostics(),store=createSaveStore({name:'meta-otel-'+randomUUID(),indexedDB,IDBKeyRange});
const A='100000001',H='harmony',token='123456:LOCAL_FIXTURE_NOT_A_REAL_SECRET',endpoint='https://meta-save-fixture.invalid/snapshot',tgurl='https://api.telegram.org/bot'+token+'/sendMessage';
let offline=true,limited=true;
const server=setupServer(http.post(endpoint,async({request})=>{if(offline)return HttpResponse.error();const body=await request.json();return HttpResponse.json({account:body.account,mode:body.mode,version:body.version,baseTag:body.baseTag,newTag:'fixture-1'})}),http.post(tgurl,()=>limited?HttpResponse.json({ok:false,error_code:429,description:'fixture',parameters:{retry_after:42}},{status:429}):HttpResponse.json({ok:true,result:{message_id:1}})));
server.listen({onUnhandledRequest:'error'});
try{
 await store.save(A,H,{privateWorld:'SENSITIVE_FIXTURE_DATA'},0);
 const sync=createOutboxSync(store,async body=>{const r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('HTTP');return r.json()},diag);
 assert.equal((await sync(A,H)).status,'retained');assert.equal((await store.pending(A,H)).version,1);offline=false;assert.equal((await sync(A,H)).status,'synced');assert.equal(await store.pending(A,H),undefined);
 const tg=createTelegramTransport(token,globalThis.fetch,diag),request=()=>tg(tgurl,{method:'POST',body:JSON.stringify({chat_id:A,text:'SENSITIVE_FIXTURE_DATA'})});
 assert.equal((await request()).status,429);limited=false;assert.equal((await request()).status,200);
 assert.equal(choose(plan,{serverReleaseBlocked:true},diag).next,'TG05');
 assert.throws(()=>choose({}, {},diag));
 for(let i=0;i<80;i++)choose(plan,{serverReleaseBlocked:true},diag);
 const s=diag.snapshot(), find=(op,outcome)=>s.metrics.find(m=>m.operation===op&&m.outcome===outcome);
 for(const [op,outcome] of [['save.sync','retained'],['save.sync','synced'],['telegram.send','rate_limited'],['telegram.send','ok'],['plan.route','work'],['plan.route','error']])assert.ok(find(op,outcome));
 assert.equal(find('plan.route','work').count,81);assert.equal(s.recent.length,32);assert.ok(s.metrics.every(m=>Number.isFinite(m.totalMs)&&m.totalMs>=0));
 // Validate exact fields, not decimal substrings in floating-point timings.
 function privacy(snapshot){
  const keys=(o,expected)=>assert.deepEqual(Object.keys(o).sort(),expected.slice().sort());
  keys(snapshot,['metrics','recent']);
  const operations=new Set(['telegram.send','save.sync','plan.route']);
  const outcomes=new Set(['ok','error','rate_limited','rejected','retained','synced','stale','busy','empty','work','blocked','local_complete']);
  const duration=n=>assert.ok(typeof n==='number'&&Number.isFinite(n)&&n>=0&&n!==Number(A));
  for(const row of snapshot.metrics){
   keys(row,['operation','outcome','count','totalMs','maxMs']);
   assert.ok(operations.has(row.operation)&&outcomes.has(row.outcome));
   assert.ok(Number.isSafeInteger(row.count)&&row.count>0&&row.count!==Number(A));
   duration(row.totalMs);duration(row.maxMs);
  }
  for(const row of snapshot.recent){
   keys(row,['operation','outcome','durationMs','status']);
   assert.ok(operations.has(row.operation)&&outcomes.has(row.outcome));
   duration(row.durationMs);assert.ok([0,1,2].includes(row.status));
  }
 }
 privacy(s);
 // A valid duration may contain the account digits as its decimal suffix.
 const decimal=structuredClone(s);decimal.metrics[0].totalMs=64.63364100000001;privacy(decimal);
 for(const mutate of [
  x=>{x.metrics[0].account=A;},
  x=>{x.metrics[0].operation=token;},
  x=>{x.recent[0].durationMs=Number(A);},
  x=>{x.recent[0].outcome='SENSITIVE_FIXTURE_DATA';}
 ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>privacy(bad));}
 await diag.close();assert.equal(choose(plan,{},diag).next,'TG05');
 console.log(JSON.stringify({status:'local_pass',engine:'opentelemetry+grammy+dexie+msw+graphlib+xstate+zod',sha,checks:['retained outbox','confirmed sync','429 classification','successful delivery','DAG routing','error classification','bounded local metrics','secret exclusion','shutdown preserves operation'],production:false,exporter:false}));
}finally{server.close();store.close();await store.db.delete();await diag.close()}
