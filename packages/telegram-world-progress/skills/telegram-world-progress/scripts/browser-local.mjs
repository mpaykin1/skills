import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {PNG} from 'pngjs';
const [dir,sha]=process.argv.slice(2);
if(!dir||! /^[a-f0-9]{40}$/.test(sha||''))throw Error('checkout and exact SHA required');
const root=resolve(dir), git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.glb':'model/gltf-binary','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+sep))throw Error('path');if((await stat(p)).isDirectory())p=resolve(p,'index.html');res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(p));}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const checks=[];const errors=[];
const result={repo:'mpaykin1/meta6-lab',pr:454,sha,engine:'playwright',scope:'local browser, no Telegram device or cloud',accepted:false,cloudVerified:false,telegramDeviceVerified:false,checks};
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 // Local public frontend only. Never simulate a signed Telegram account or call Bot API.
 await context.route('https://telegram.org/js/telegram-web-app.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:'/* standalone browser, no Telegram account */'}));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const url=`http://127.0.0.1:${server.address().port}/telegram-mini-app/`;
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#harmonyMode').waitFor({state:'visible'});await page.waitForFunction(()=>!document.getElementById('harmonyMode').disabled);
 assert.match(await page.locator('#genieMode').getAttribute('href'),/https:\/\/t\.me\/World_serverbot\?start=genie$/);checks.push('mode navigation controls');
 await page.locator('#harmonyMode').click({timeout:30000});
 const frame=page.frameLocator('#frame');await frame.locator('canvas#c').waitFor({state:'visible',timeout:90000});
 const island=()=>page.evaluate(()=>{const a=document.getElementById('frame').contentWindow.__OBSERVER_WORLD_V7__;return a?.ready?{count:a.objects().length,draws:a.native.renderer.info.render.calls}:null;});
 const until=async(fn,msg)=>{for(let i=0;i<90;i++){if(await fn())return;await page.waitForTimeout(1000);}throw Error(msg);};
 await until(async()=>{const a=await island();return a&&a.draws>0;},'Original 3D renderer did not render');
 const start=frame.locator('#btnStart');if(await start.isVisible())await start.click();
 const canvas=frame.locator('canvas#c');
 function pixels(buf){const p=PNG.sync.read(buf);const colors=new Set();for(let y=Math.floor(p.height*.2);y<p.height*.8;y+=4)for(let x=Math.floor(p.width*.15);x<p.width*.85;x+=4){let i=(y*p.width+x)*4;colors.add((p.data[i]>>3)*1024+(p.data[i+1]>>3)*32+(p.data[i+2]>>3));}return colors.size;}
 const a=await canvas.screenshot({timeout:30000});await page.waitForTimeout(1200);const b=await canvas.screenshot({timeout:30000});assert.ok(pixels(a)>20&&pixels(b)>20&&!a.equals(b),'Blank or unchanged rendered canvas');checks.push('two nonblank changing 3D frames');
 // Chromium disallows resizing a fullscreen browser window. Exit the actual
 // DOM fullscreen session, then normalize the browser window before rotating.
 await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});
 await page.waitForFunction(()=>!document.fullscreenElement);
 const cdp=await context.newCDPSession(page);
 try{
  const {windowId,bounds}=await cdp.send('Browser.getWindowForTarget');
  if(bounds.windowState!=='normal')await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}});
 }finally{await cdp.detach();}
 await page.setViewportSize({width:844,height:390});
 await page.waitForFunction(()=>innerWidth>innerHeight);await page.waitForTimeout(700);const c=await canvas.boundingBox();assert.ok(c&&c.width>250&&c.height>120);assert.ok(pixels(await canvas.screenshot())>20);checks.push('landscape nonblank render');
 await page.locator('#back').click();await page.locator('#worldMarket button').first().click();await until(async()=>{const v=await island();return v&&v.draws>0;},'Market island did not load');
 if(await start.isVisible())await start.click();const count=(await island()).count;await page.locator('#worldPurchase').click();await until(async()=>{const v=await island();return v&&v.count>count;},'Purchase did not place an object');await page.locator('#back').click();
 assert.equal(Number(await page.locator('#worldCoins').innerText()),80);checks.push('actual purchase and local debit');
 // The actual integrated game must have persisted its purchase to native Dexie,
 // not only the synchronous legacy localStorage copy.
 await until(async()=>page.evaluate(async()=>{
  if(!window.MetaHarmonyJournal)return false;
  const j=window.MetaHarmonyJournal.createHarmonyJournal('browser');
  try{
   const saved=await j.restore({rev:0,world:null,earned:[],used:[]});
   return Number(saved.spent)===20&&JSON.parse(saved.world||'null')?.objects?.length>0;
  }finally{j.close();}
 }), 'Native Dexie journal did not persist actual purchase');
 checks.push('actual game purchase persisted to native IndexedDB');
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#harmonyMode').click({timeout:30000});await until(async()=>{const v=await island();return v&&v.draws>0&&v.count>count;},'Purchased object did not persist');await page.locator('#back').click();assert.equal(Number(await page.locator('#worldCoins').innerText()),80);checks.push('reload restores purchase');
 // Simulate loss of the synchronous mirror while keeping the original page open.
 // A new same-origin page must restore from the real IndexedDB journal.
 await page.evaluate(()=>localStorage.removeItem('meta_world_v1_browser'));
 const recovery=await context.newPage();recovery.on('pageerror',e=>errors.push(e.message));
 await recovery.goto(url,{waitUntil:'domcontentloaded'});
 await recovery.waitForFunction(()=>!document.getElementById('worldGo').disabled);
 assert.equal(Number(await recovery.locator('#worldCoins').innerText()),80);
 const restored=await recovery.evaluate(()=>JSON.parse(localStorage.getItem('meta_world_v1_browser')||'null'));
 assert.ok(restored&&JSON.parse(restored.world).objects.length>count,'Journal did not restore actual island');
 await recovery.close();
 checks.push('native IndexedDB recovers lost localStorage mirror');
 assert.deepEqual(errors,[],'Uncaught browser errors');checks.push('no uncaught JS errors');
 console.log(JSON.stringify({...result,status:'local_pass'}));
}catch(e){console.log(JSON.stringify({...result,status:'local_failed',error:String(e.message).slice(0,400)}));process.exitCode=1;}finally{await browser?.close();await new Promise(r=>server.close(r));}
