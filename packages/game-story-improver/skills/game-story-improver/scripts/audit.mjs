import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const input=process.argv[2]; if(!input){console.error('node audit.mjs GAME_URL_OR_HTML [PRAVILA.md]');process.exit(2)}
const rulesPath=process.argv[3]||new URL('../references/PRAVILA.md',import.meta.url);
let rules;try{rules=await fs.readFile(rulesPath,'utf8')}catch{console.error('BLOCKED_RULES: obtain exact PRAVILA.md from SOURCES.md');process.exit(2)}
const ids=[...new Set([...rules.matchAll(/^\|\s*([A-Z]+\d+)\s*\|/gm)].map(x=>x[1]))];if(!ids.length){console.error('BLOCKED_RULES: no rule IDs');process.exit(2)}
let pw;try{pw=await import('playwright')}catch{console.error('BLOCKED_INFRA: npm install; npx playwright install chromium webkit');process.exit(2)}
const url=/^https?:\/\//.test(input)?input:pathToFileURL(path.resolve(input)).href;
const results=[];
for(const [engine,opts] of [['chromium',{viewport:{width:1280,height:720}}],['webkit',{viewport:{width:375,height:667},hasTouch:true,isMobile:true}]]){
 const rows=new Map(ids.map(id=>[id,{id,status:'РУЧНАЯ',evidence:'Проверить точное условие из PRAVILA.md; автоматический адаптер не реализован'}]));
 const set=(id,status,evidence)=>{if(rows.has(id))rows.set(id,{id,status,evidence})};
 let b;try{b=await pw[engine].launch();const context=await b.newContext(opts);await context.addInitScript(()=>{for(const k of ['t','P','g','W','H'])Object.defineProperty(window,k,{value:Symbol(k),configurable:true,writable:true});});
 const page=await context.newPage();const errors=[],external=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>{const u=r.url();if(/^https?:/.test(u)&&new URL(u).origin!==new URL(url).origin)external.push(u)});
 const response=await page.goto(url,{waitUntil:'load',timeout:20000});await page.waitForTimeout(3000);
 const info=await page.evaluate(()=>({version:typeof GAME_VERSION!=='undefined'?String(GAME_VERSION):window.GAME_VERSION??null,inventory:typeof window.__INV!=='undefined',buttons:[...document.querySelectorAll('button,[role=button]')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&r.height&&s.visibility!=='hidden'&&s.display!=='none'}).map(e=>({text:e.innerText.trim(),aria:e.getAttribute('aria-label')})),scrollY:window.scrollY}));
 set('WK2',info.version?'РУЧНАЯ':'FAIL',info.version?'GAME_VERSION='+info.version+'; verify prior version retained':'GAME_VERSION not exposed; verify source before final classification');
 set('WK3',info.inventory?'РУЧНАЯ':'FAIL',info.inventory?'__INV present; compare before/after actual inventory':'window.__INV missing');
 set('PF5',errors.length?'FAIL':'РУЧНАЯ',errors.length?errors.join('\n'):'No errors during load with occupied globals; full playthrough required');
 set('PF6',external.length?'FAIL':'РУЧНАЯ',external.length?external.join('\n'):'No cross-origin HTTP requests observed during load; inspect full offline run');
 set('UI3','РУЧНАЯ',JSON.stringify(info.buttons)+'; exclude menus and distinguish glyphs from text');
 await page.screenshot({path:`audit-${engine}.png`});results.push({engine,url,httpStatus:response?.status()??null,rows:[...rows.values()],errors});await context.close();
 }catch(e){results.push({engine,url,blocked:String(e),rows:[...rows.values()]});}finally{await b?.close()}
}
console.log(JSON.stringify(results,null,2));process.exitCode=results.some(r=>r.blocked||r.rows.some(x=>x.status==='FAIL'))?1:2;
