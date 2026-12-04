import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {progressClock, inventoryIds, compareInventory, validateBaseline} from './guards.mjs';
const args=process.argv.slice(2), input=args.shift();
if(!input){console.error('node audit.mjs GAME [PRAVILA.md] [--route route.json] [--out dir] [--engine chromium|webkit]');process.exit(2)}
const rulesPath=args[0]&&!args[0].startsWith('--')?args.shift():new URL('../references/PRAVILA.md',import.meta.url);
const flags=Object.fromEntries(Array.from({length:args.length/2},(_,i)=>[args[i*2],args[i*2+1]]));
let rules,pw,route;
try{rules=await fs.readFile(rulesPath,'utf8');pw=await import(process.env.Z24_PLAYWRIGHT_MODULE||'playwright');route=flags['--route']?JSON.parse(await fs.readFile(flags['--route'],'utf8')):null}catch(e){console.error('BLOCKED:',String(e));process.exit(2)}
const ids=[...new Set([...rules.matchAll(/^\|\s*([A-Z]+\d+)\s*\|/gm)].map(x=>x[1]))];
if(!ids.length){console.error('BLOCKED_RULES: no rule IDs');process.exit(2)}
const url=/^https?:\/\//.test(input)?input:pathToFileURL(path.resolve(input)).href;
const fixtureMode=flags['--fixture']==='yes';
let sourceHash=null,baseline=null;
try{if(url.startsWith('file:'))sourceHash=createHash('sha256').update(await fs.readFile(input)).digest('hex');
 if(flags['--baseline'])baseline=validateBaseline(JSON.parse(await fs.readFile(flags['--baseline'],'utf8')),sourceHash,fixtureMode);
 if(flags['--capture-baseline']==='yes'&&(!sourceHash||baseline))throw Error('Capture requires a local original HTML and no --baseline');
}catch(e){console.error(String(e));process.exit(2)}
const baselineProfiles={};
const out=flags['--out']||'audit-output';await fs.mkdir(out,{recursive:true});
const cases=[['chromium','desktop',{viewport:{width:1280,height:720}}],['chromium','square',{viewport:{width:667,height:667}}],['webkit','iphone',{viewport:{width:375,height:667},hasTouch:true,isMobile:true,deviceScaleFactor:2}]];
if(flags['--mobile-chromium']==='yes')cases.push(['chromium','touch-chromium',{viewport:{width:375,height:667},hasTouch:true,isMobile:true,deviceScaleFactor:2}]);
const snapshot=()=>{
 const a=window.__Z24_AUDIT, s=typeof a?.state==='function'?a.state():null;
 const visible=e=>{const r=e.getBoundingClientRect();if(!(r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.x<innerWidth&&r.y<innerHeight)||e.closest('[hidden],[inert]'))return false;for(let p=e;p;p=p.parentElement){const c=getComputedStyle(p);if(c.visibility==='hidden'||c.display==='none'||Number(c.opacity)===0)return false}return true};
 const rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
 const menu=e=>e.closest('[data-z24-menu],[data-z24-transient]');
 const root=document.querySelector('[data-z24-gameplay]');
 const text=[];if(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(n.textContent.trim()&&e&&visible(e)&&!menu(e)&&!e.closest('script,style,button,[role=button],svg'))text.push(n.textContent.trim())}}
 const buttons=[...document.querySelectorAll('button,[role=button],a[href],[data-z24-control]')].filter(e=>visible(e)&&!menu(e)).map(e=>({id:e.getAttribute('data-z24-control'),text:(e.innerText||'').trim(),aria:e.getAttribute('aria-label'),rect:rect(e)}));
 const boxes=[...document.querySelectorAll('[data-z24-zone]')].filter(visible).map(e=>({id:e.getAttribute('data-z24-zone'),rect:rect(e)}));
 const canvas=document.querySelector('canvas');const inv=window.__INV;
 return {state:s,root:!!root,text,buttons,boxes,scroll:[scrollX,scrollY],canvas:canvas?rect(canvas):null,version:s?.version??window.GAME_VERSION??(typeof GAME_VERSION!=='undefined'?GAME_VERSION:null),inventory:inv==null?null:JSON.parse(JSON.stringify(inv)),audio:window.__z24Audio?.map(x=>x.state)||[],load:window.__z24Load||[],readyAt:window.__z24Ready??null};
};
const overlap=(a,b)=>Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>1&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>1;
const semantic=s=>s&&JSON.stringify([s.progress,s.goal,s.level,s.done,s.feedback]);
const results=[];
for(const [engine,label,opts] of cases){
 if(flags['--engine']&&flags['--engine']!==engine||flags['--case']&&flags['--case']!==label)continue;
 const rows=new Map(ids.map(id=>[id,{id,status:'РУЧНАЯ',evidence:'Проверить условие в PRAVILA.md; данных для автоматического PASS нет'}]));
 const set=(id,status,evidence)=>{if(rows.has(id)&&rows.get(id).status!=='FAIL')rows.set(id,{id,status,evidence})};
 let b;const errors=[],external=[],samples=[],actions=[];let blocked=null,httpStatus=null;
 try{
  const launch={headless:true};if(engine==='chromium'&&process.env.Z24_CHROMIUM_EXECUTABLE)launch.executablePath=process.env.Z24_CHROMIUM_EXECUTABLE;
  b=await pw[engine].launch(launch);const ctx=await b.newContext(opts);
  const instrument=()=>{
   if(window.__z24Instrumented)return;window.__z24Instrumented=true;
   for(const k of ['t','P','g','W','H'])Object.defineProperty(window,k,{value:Symbol(k),configurable:true,writable:true});
   window.__z24Audio=[];for(const key of ['AudioContext','webkitAudioContext']){const C=window[key];if(C)window[key]=new Proxy(C,{construct(target,args,newTarget){const x=Reflect.construct(target,args,newTarget);window.__z24Audio.push(x);return x}})}
   window.__z24Load=[];const observe=()=>{const e=document.querySelector('[data-z24-loading]');if(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'){const t=e.innerText.trim();if(t&&!window.__z24Load.includes(t))window.__z24Load.push(t)}try{if(window.__z24Ready==null&&window.__Z24_AUDIT?.state()?.ready===true)window.__z24Ready=performance.now()}catch{}};
   new MutationObserver(observe).observe(document,{subtree:true,childList:true,characterData:true,attributes:true});setInterval(observe,20);
  };await ctx.addInitScript(instrument);
  await ctx.route('**/*',async r=>{const u=r.request().url();if(/^https?:/.test(u)&&new URL(u).origin!==new URL(url).origin){external.push(u);return r.abort()}return r.continue()});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const fixture=flags['--fixture']==='yes';let response;if(fixture){if(!url.startsWith('file:'))throw Error('Fixture mode accepts only local synthetic HTML');await page.evaluate(instrument);await page.setContent(await fs.readFile(input,'utf8'),{waitUntil:'load',timeout:20000})}else response=await page.goto(url,{waitUntil:'load',timeout:20000});httpStatus=response?.status()??null;if(httpStatus!==null&&httpStatus>=400)throw Error('HTTP '+httpStatus);
  await page.waitForTimeout(100);const collect=async()=>{const s=await page.evaluate(snapshot);samples.push(s);return s};
  const initial=await collect();await page.screenshot({path:path.join(out,label+'-start.png')});
  const clock=progressClock(performance.now());clock.observe(initial.state,performance.now());
  let maxStuck=0,complete=false,dragChecked=false,dragBad=false,escapeChecked=false,escapeBad=false,unknownControl=false;
  const covered=new Set(),steps=route?.[label]||route?.steps||[];
  const checkProgress=s=>{clock.observe(s.state,performance.now());maxStuck=clock.result().max;return s};
  const sample=async()=>checkProgress(await collect());
  const wait=async ms=>{const end=Date.now()+ms;while(Date.now()<end){await page.waitForTimeout(Math.min(250,end-Date.now()));await sample()}};
  for(const [i,step] of steps.entries()){
   const before=await sample();let control=null;
   if(step.action==='tap'){const loc=page.locator(step.selector);control=await loc.getAttribute('data-z24-control');if(opts.hasTouch)await loc.tap();else await loc.click()}
   else if(step.action==='key'){await page.keyboard.press(step.key)}
   else if(step.action==='wait'){await wait(step.ms??250)}
   else if(step.action==='drag'){
    const [x,y]=step.from,[u,v]=step.to,ms=step.ms??10000,firstSample=samples.length;
    if(opts.hasTouch&&engine!=='chromium'){unknownControl=true;actions.push({i,blocked:'WebKit touch drag requires device driver'});continue}
    if(opts.hasTouch){const cdp=await ctx.newCDPSession(page);const touch=(type,a,b)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:a,y:b,id:1}]});await touch('touchStart',x,y);for(let j=1;j<=10;j++)await touch('touchMove',x+(u-x)*j/10,y+(v-y)*j/10);await wait(ms);await touch('touchEnd');await cdp.detach()}else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(u,v,{steps:10});await wait(ms);await page.mouse.up()}
    if(ms>=10000&&before.canvas){dragChecked=true;dragBad ||= samples.slice(firstSample).some(s=>s.scroll.some(Boolean)||!s.canvas||s.canvas[2]!==before.canvas[2]||s.canvas[3]!==before.canvas[3])}
   }else throw Error('Unknown input action '+step.action);
   await wait(step.settleMs??120);const after=await sample();
   if(control){covered.add(control);const changed=semantic(before.state)!==semantic(after.state);actions.push({i,control,changed});if(before.state&&after.state&&!changed)set('CT1','FAIL','Control '+control+' produced no semantic response');}
   if(step.action==='key'&&step.key==='Escape'&&typeof before.state?.paused==='boolean'&&typeof after.state?.paused==='boolean'){escapeChecked=true;escapeBad ||= !before.state.paused&&after.state.paused}
   if(step.screenshot)await page.screenshot({path:path.join(out,label+'-'+i+'.png')});
  }
  const final=await sample();complete=final.state?.done===true&&final.state?.goal!=null&&Array.isArray(final.state?.levelsCompleted)&&new Set(final.state.levelsCompleted).size===final.state.totalLevels&&final.state.levelsCompleted.length===final.state.totalLevels&&final.state.totalLevels>0;
  const playing=samples.filter(s=>s.root&&s.state?.phase==='playing');
  const leaked=playing.flatMap(s=>s.text);if(leaked.length)set('UI1','FAIL',JSON.stringify([...new Set(leaked)]));else if(playing.length)set('UI1','PASS','No visible non-exempt DOM text in sampled marked gameplay; canvas text remains visual review');
  const allButtons=playing.flatMap(s=>s.buttons);const bad=allButtons.filter(x=>/[\p{L}\p{N}]/u.test(x.text)||!x.aria);if(bad.length)set('UI3','FAIL',JSON.stringify(bad));else if(allButtons.length)set('UI3','PASS','Sampled DOM controls use glyphs and aria-label');
  const collisions=samples.flatMap(s=>s.boxes.flatMap((a,i)=>s.boxes.slice(i+1).filter(b=>a.id!==b.id&&overlap(a.rect,b.rect)).map(b=>[a.id,b.id])));if(collisions.length)set('UI5','FAIL',JSON.stringify(collisions));else set('UI5','РУЧНАЯ','Screenshots saved; marked zone intersections absent; visual inspection required');
  if(dragChecked)set('UI6',dragBad?'FAIL':'PASS','10 s joystick drag: scroll and canvas dimensions');
  if(escapeChecked)set('UI8',escapeBad?'FAIL':'PASS','Escape input compared against paused state');
  const ready=samples.find(s=>s.readyAt!=null)?.readyAt;if(ready!=null)set('S1',ready>3000?'FAIL':'PASS','Control-ready timestamp '+Math.round(ready)+' ms');
  if(final.load.length)set('S2','FAIL','Visible loading text: '+final.load.join('; '));else set('S2','РУЧНАЯ','No marked loading text observed; visual verification of loader and Bridge timeout required');
  if(maxStuck>60000)set('NT6','FAIL','No semantic progress for '+maxStuck+' ms');else if(steps.length&&final.state&&!complete&&!unknownControl)set('NT6','FAIL','Input route ended without completing all levels and non-null goal');else if(complete&&steps.some(s=>['tap','key','drag'].includes(s.action))&&!initial.state?.done&&!unknownControl&&clock.result().observed&&!clock.result().missing)set('NT6','PASS','Actual inputs completed '+final.state.totalLevels+' levels; longest observed unchanged progress '+maxStuck+' ms');
  if(complete&&allButtons.length&&allButtons.every(x=>x.id&&covered.has(x.id))&&actions.filter(a=>a.control).every(a=>a.changed)&&!unknownControl)set('CT1','PASS','All observed marked controls exercised with semantic response');
  if(opts.hasTouch&&steps.some(s=>s.action==='tap')&&final.audio.length)set('SN9',final.audio.includes('running')?(engine==='webkit'?'PASS':'РУЧНАЯ'):'FAIL','AudioContext states after actual touchscreen tap: '+final.audio.join(',')+(engine==='webkit'?'':'; Chromium is not iPhone WebKit'));
  const render=samples.map(s=>s.state?.render).filter(Boolean);const over=render.filter(r=>r.lights>4||r.disabledLights>0||r.calls>150||r.triangles>150000||r.sceneRenders>1||r.geometryBytes>65536);if(over.length)set('PF2','FAIL',JSON.stringify(over));else if(render.length)set('PF2','РУЧНАЯ','Observed renderer metrics within limits; verify full mobile frame budget');
  set('PF5',errors.length?'FAIL':complete&&!unknownControl?'PASS':'РУЧНАЯ',errors.length?errors.join('\n'):'Occupied globals; '+(complete?'completed route without errors':'full route required'));
  set('PF6',external.length?'FAIL':'РУЧНАЯ',external.length?external.join('\n'):'No external HTTP requests observed; offline reload and full path required');
  if(final.version==null&&flags['--fixture']==='yes'&&!/\bGAME_VERSION\s*=/.test(await fs.readFile(input,'utf8')))set('WK2','FAIL','GAME_VERSION missing in fixture source and runtime');else if(final.version==null)set('WK2','РУЧНАЯ','GAME_VERSION not exposed; inspect source');else set('WK2','РУЧНАЯ','GAME_VERSION='+final.version+'; verify prior version retained');
  if(final.inventory===null)set('WK3','FAIL','window.__INV missing');else if(Array.isArray(final.inventory.lost)&&final.inventory.lost.length)set('WK3','FAIL','Lost inventory: '+JSON.stringify(final.inventory.lost));else {
   const initialIds=inventoryIds(initial.inventory),finalIds=inventoryIds(final.inventory);
   if(flags['--capture-baseline']==='yes'&&initialIds&&finalIds&&!errors.length&&complete&&!unknownControl&&!initial.state?.done&&steps.some(s=>['tap','key','drag'].includes(s.action)))baselineProfiles[label]={initial:initialIds,final:finalIds};
   if(baseline?.profiles[label]){const p=baseline.profiles[label];for(const [phase,inv] of [['initial',initial.inventory],['final',final.inventory]]){const r=compareInventory(inv,p[phase]);set('WK3',r.status,phase+': '+r.evidence);}}
   else set('WK3','РУЧНАЯ','Inventory present; independent baseline required (--baseline)');
  }
  await page.screenshot({path:path.join(out,label+'-end.png')});await ctx.close();
 }catch(e){blocked=String(e)}finally{await b?.close()}
 if(errors.length)set('PF5','FAIL',errors.join('\n'));if(external.length)set('PF6','FAIL',external.join('\n'));
 results.push({engine,label,url,fixture:flags['--fixture']==='yes',httpStatus,blocked,rows:[...rows.values()],errors,external,actions});
}
if(!results.length){console.error('BLOCKED: no matching browser profile');process.exit(2)}
if(flags['--capture-baseline']==='yes'){await fs.rm(path.join(out,'baseline.json'),{force:true});if(Object.keys(baselineProfiles).length)await fs.writeFile(path.join(out,'baseline.json'),JSON.stringify({schema:1,source:url,sha256:sourceHash,fixture:fixtureMode,profiles:baselineProfiles},null,2));else console.error('BLOCKED_BASELINE: no qualified original profiles');}
await fs.writeFile(path.join(out,'audit.json'),JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));process.exitCode=results.some(r=>r.rows.some(x=>x.status==='FAIL'))?1:results.some(r=>r.blocked||r.rows.some(x=>x.status==='РУЧНАЯ'))?2:0;
