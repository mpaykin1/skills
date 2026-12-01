import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, realpathSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Run the actual checked-out Telegram modules against a disposable database.
// No bot token, production D1 binding, outbound requests or simulated PASS.
const root=realpathSync(resolve(process.argv[2]||'.'));
const expected=process.argv[3];
const engine=process.argv[4]||'miniflare';
if(!/^[a-f0-9]{40}$/i.test(expected||'')||!['miniflare','sqlite'].includes(engine))throw Error('Usage: node d1-local.mjs WORLD_SERVER_CHECKOUT EXPECTED_SHA [miniflare|sqlite]');
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
if(git('rev-parse','HEAD')!==expected||git('status','--porcelain','--untracked-files=no'))throw Error('Exact clean candidate checkout required');
const origin=git('config','--get','remote.origin.url');
if(!/^(https:\/\/github\.com\/|git@github\.com:)mpaykin1\/World_server(?:\.git)?$/i.test(origin))throw Error('Only the canonical World_server repository is supported');
let dispose, db;
if(engine==='miniflare'){
 const {Miniflare}=await import('miniflare');
 const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("local only")}}',compatibilityDate:'2025-10-11',d1Databases:['TELEGRAM_DB'],d1Persist:false});
 dispose=()=>mf.dispose();
 try{db=await mf.getD1Database('TELEGRAM_DB')}catch(e){await dispose();throw e}
}else{
 // SQLite verifies SQL and state transitions, NOT workerd or Cloudflare parity.
 const {DatabaseSync}=await import('node:sqlite');const sqlite=new DatabaseSync(':memory:');dispose=()=>sqlite.close();
 db={exec:async sql=>sqlite.exec(sql),prepare(sql){const stmt=sqlite.prepare(sql);const bind=(...args)=>({run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}}),first:async()=>stmt.get(...args)||null,all:async()=>({results:stmt.all(...args)})});return {...bind(),bind}}};
}
let stage='migrations';
const now=()=>Math.floor(Date.now()/1000);
try{
 const migrationRoot=join(root,'migrations/telegram-d1');
 for(const name of readdirSync(migrationRoot).filter(n=>/^\d+.*\.sql$/.test(n)).sort()){
  const sql=readFileSync(join(migrationRoot,name),'utf8');
  if(engine==='sqlite')await db.exec(sql);
  else for(const statement of sql.replace(/^\s*--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(statement).run();
 }
 stage='import real modules';
 const state=await import(pathToFileURL(join(root,'telegram-state.mjs')).href);
 const news=await import(pathToFileURL(join(root,'telegram-world-news.mjs')).href);
 const env={TELEGRAM_DB:db,TELEGRAM_BOT_TOKEN:'123456:LOCAL_FIXTURE_NOT_A_REAL_SECRET'};
 const out=[];let rateLimit=false;
 const fetcher=async(url,req)=>{
  assert.match(String(url),/^https:\/\/api\.telegram\.org\/bot123456:LOCAL_FIXTURE_NOT_A_REAL_SECRET\/(sendMessage|answerCallbackQuery)$/);
  const payload=JSON.parse(req.body);out.push({method:String(url).split('/').at(-1),payload});
  if(rateLimit&&String(url).endsWith('/sendMessage'))return new Response(JSON.stringify({ok:false,error_code:429,parameters:{retry_after:420}}),{status:429});
  return new Response(JSON.stringify({ok:true,result:{}}),{status:200});
 };
 const command=(id,text,update_id)=>news.newsCommand({update_id,message:{chat:{id,type:'private'},text}},env,fetcher);
 const a='100000001',b='100000002';
 stage='session isolation';
 const sa=await state.loadSession(db,a), sb=await state.loadSession(db,b);
 assert.equal(sa.chatId,a);assert.equal(sb.chatId,b);const before=JSON.stringify(sa.world);
 stage='subscription and replay';
 await command(Number(a),'/news_on',1);await command(Number(a),'/news_on',1);
 await command(Number(b),'/news_off',2);
 const pref=await db.prepare('SELECT enabled,last_update_id FROM telegram_world_news WHERE chat_id=?').bind(a).first();assert.equal(pref.enabled,1);assert.equal(pref.last_update_id,1);
 assert.equal(out.filter(x=>x.method==='sendMessage'&&String(x.payload.chat_id)===a).length,1);
 const due=async(id)=>db.prepare('UPDATE telegram_world_news SET next_at=? WHERE chat_id=?').bind(now()-60,id).run();
 stage='concurrent daily delivery';
 await due(a);await due(b);out.length=0;
 await Promise.all([news.sendDueWorldNews(env,fetcher),news.sendDueWorldNews(env,fetcher)]);
 const sends=out.filter(x=>x.method==='sendMessage');assert.equal(sends.length,1);assert.equal(String(sends[0].payload.chat_id),a);assert.equal(sends[0].payload.disable_notification,true);assert.match(sends[0].payload.text,/Злой джинн/);
 await news.sendDueWorldNews(env,fetcher);assert.equal(out.filter(x=>x.method==='sendMessage').length,1);
 assert.equal(JSON.stringify((await state.loadSession(db,a)).world),before);
 stage='rate-limit backoff';
 await due(a);rateLimit=true;await news.sendDueWorldNews(env,fetcher);rateLimit=false;
 const backoff=await db.prepare('SELECT next_at FROM telegram_world_news WHERE chat_id=?').bind(a).first();assert.ok(backoff.next_at>=now()+410&&backoff.next_at<=now()+430);
 stage='unsubscribe';
 await command(Number(a),'/news_off',3);await due(a);out.length=0;await news.sendDueWorldNews(env,fetcher);assert.equal(out.length,0);
 assert.equal(JSON.stringify((await state.loadSession(db,a)).world),before);
 console.log(JSON.stringify({status:'local_pass',scope:'TG11/TG31 partial local criteria only',repo:'mpaykin1/World_server',sha:expected,engine,checks:['migration','session isolation','subscription replay','concurrent delivery','quiet message','unchanged world','429 backoff','unsubscribe'],cloudVerified:false,telegramDeliveryVerified:false,accepted:false}));
}catch(e){console.error(JSON.stringify({status:'local_failed',stage,engine,sha:expected,error:String(e.message).slice(0,400)}));process.exitCode=1;}finally{await dispose()}
