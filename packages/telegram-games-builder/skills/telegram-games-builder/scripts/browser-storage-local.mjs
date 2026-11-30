import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {createServer} from 'node:http';
import {writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const entry=fileURLToPath(new URL('./harmony-journal.mjs',import.meta.url));
const bundle=await build({entryPoints:[entry],bundle:true,format:'iife',globalName:'MetaHarmonyJournal',platform:'browser',target:['safari15','chrome100'],minify:true,legalComments:'inline',write:false});
const code=bundle.outputFiles[0].contents;assert.ok(code.byteLength<320*1024,'Unexpected client persistence bundle size: '+code.byteLength+' bytes');
const server=createServer((req,res)=>{if(req.url==='/journal.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(code)}else if(req.url==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><script src="/journal.js"></script>')}else{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const checks=[];
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:'+server.address().port+'/';await page.goto(url);
 const r=await page.evaluate(async()=>{
  const {createHarmonyJournal}=window.MetaHarmonyJournal;
  const a=createHarmonyJournal('100000001'),b=createHarmonyJournal('100000002');
  const empty={rev:0,world:null,earned:[],used:[]};const old={rev:1,world:JSON.stringify({version:7,objects:[]}),earned:['seed'],used:[]};
  const first=await a.restore(old);const next={...first,rev:2,world:JSON.stringify({version:7,objects:[{kind:'granary',x:8,z:8}]})};await a.persist(next);await a.flush();
  const isolated=await b.restore(empty);let stale=false,conflict=false;
  try{await a.persist(old)}catch(e){stale=e.message==='JOURNAL_STALE'}
  try{await a.persist({...next,earned:['fake']})}catch(e){conflict=e.message==='JOURNAL_CONFLICT'}
  a.close();b.close();return {first,isolated,stale,conflict,native:!!window.indexedDB};
 });
 assert.ok(r.native&&r.stale&&r.conflict);assert.equal(r.first.rev,1);assert.equal(r.isolated.rev,0);checks.push('native IndexedDB','account isolation','stale and divergent revision rejection');
 await page.reload();const restored=await page.evaluate(async()=>{const a=window.MetaHarmonyJournal.createHarmonyJournal('100000001');const r=await a.restore({rev:0,world:null,earned:[],used:[]});a.close();return r});
 assert.equal(restored.rev,2);assert.equal(JSON.parse(restored.world).objects[0].kind,'granary');checks.push('reload restores local world');
 const second=await context.newPage();await second.goto(url);const edit=await second.evaluate(async()=>{const a=window.MetaHarmonyJournal.createHarmonyJournal('100000001');const r=await a.restore({rev:0,world:null,earned:[],used:[]});await a.persist({...r,rev:3,used:['seed']});a.close();return r.rev;});assert.equal(edit,2);
 const updated=await page.evaluate(async()=>{const a=window.MetaHarmonyJournal.createHarmonyJournal('100000001');const r=await a.restore({rev:0,world:null,earned:[],used:[]});a.close();return r});assert.equal(updated.rev,3);assert.deepEqual(updated.used,['seed']);checks.push('second tab preserves account revision');
 assert.deepEqual(errors,[]);checks.push('no uncaught browser errors');
 const output=process.argv[2];if(output){const path=resolve(output);await mkdir(dirname(path),{recursive:true});await writeFile(path,code);}
 console.log(JSON.stringify({status:'local_pass',engine:'dexie+zod+esbuild+playwright',checks,bundleBytes:code.byteLength,nativeBrowserVerified:true,cloudVerified:false,production:false}));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
