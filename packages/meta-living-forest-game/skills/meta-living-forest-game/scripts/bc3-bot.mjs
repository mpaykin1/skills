// Бот Bullet Car 3: запуск как игрок, обе роли, снимки, ошибки, нагрузка на видеокарту (тот же замер, что ТЕЛЕФОН БЕЗ ТОРМОЗОВ).
import { chromium } from 'playwright';
import { PROBE } from './probe.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const file=path.resolve(process.argv[2]); const outDir=path.resolve(process.argv[3]||'shots'); fs.mkdirSync(outDir,{recursive:true});
const W=+(process.env.VW||390),H=+(process.env.VH||844);
const server=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});fs.createReadStream(file).pipe(r);}).listen(0);
const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,isMobile:true,hasTouch:true});
await ctx.addInitScript(PROBE);
// ловушка iPhone: глобальные имена уже заняты
await ctx.addInitScript(()=>{window.t=1;window.P=2;window.g=3;window.W=4;window.H=5;});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push('pageerror: '+e));page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
await page.goto(url,{waitUntil:'load',timeout:120000});await page.waitForTimeout(2500);
await page.screenshot({path:outDir+'/0-title.png'});
const measure=async(ms)=>{await page.evaluate(()=>{window.__tbt.frames=[];window.__tbt.armed=true;});await page.waitForTimeout(ms);
 return page.evaluate(()=>{const f=window.__tbt.frames.filter(x=>x.draws>0);window.__tbt.armed=false;const avg=k=>Math.round(f.reduce((s,x)=>s+x[k],0)/Math.max(1,f.length));const med=k=>{const v=f.map(x=>x[k]).sort((a,b)=>a-b);return v[v.length>>1]||0};
 return {frames:f.length,draws:avg('draws'),tris:avg('tris'),bufKB:Math.round(med('buf')/1024),texKB:Math.round(med('tex')/1024),bufMaxKB:Math.round(Math.max(0,...f.map(x=>x.buf))/1024)}});};
const steps=JSON.parse(process.env.STEPS||'[]');
await page.click('#play');await page.waitForTimeout(4000);
const res={};
res.drive=await measure(3000);await page.screenshot({path:outDir+'/1-drive.png'});
await page.click('#characterSwitch').catch(e=>errors.push('switch: '+e.message));await page.waitForTimeout(2500);
res.gunner=await measure(3000);await page.screenshot({path:outDir+'/2-gunner.png'});
for(const [i,st] of steps.entries()){ if(st.eval)await page.evaluate(st.eval).catch(e=>errors.push('step: '+e.message)); if(st.click)await page.click(st.click).catch(e=>errors.push('click: '+e.message)); await page.waitForTimeout(st.wait||1500);
 if(st.measure)res['s'+i]=await measure(st.measure); if(st.shot)await page.screenshot({path:outDir+'/'+st.shot+'.png'});}
res.state=await page.evaluate(()=>window.__game&&window.__game.state).catch(()=>null);
res.bc3=await page.evaluate(()=>window.__bc3&&window.__bc3.info&&window.__bc3.info()).catch(()=>null);
res.dbg=await page.evaluate(()=>window.__bc3&&window.__bc3.lastDbg).catch(()=>null);res.errors=errors;
console.log(JSON.stringify(res,null,1));
await browser.close();server.close();
