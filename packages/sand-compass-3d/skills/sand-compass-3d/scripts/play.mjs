// бот проходит всю игру: арена (3 фазы) → склон → мост → карта → небо → финал
import {launch} from './browser.mjs';
import fs from 'fs';const out=process.argv[3]||'/tmp/bot/play';fs.mkdirSync(out,{recursive:true});
const vw=+(process.argv[4]||900),vh=+(process.argv[5]||520);
const b=await launch();
const ctx=await b.newContext({viewport:{width:vw,height:vh},deviceScaleFactor:1,hasTouch:vw<600,isMobile:vw<600});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
await p.goto('file://'+process.argv[2]+'?qa'+(process.env.QS||''));await p.waitForTimeout(1500);
const seen={};const t0=Date.now();let shots=0;
while(Date.now()-t0<(+process.env.T||420)*1000){
 const s=await p.evaluate(()=>{const G=QA.G,H=QA.H,B=QA.B;H.hp=Math.max(H.hp,60);   // бот бессмертен: проверяем проходимость, а не мастерство
  const st=G.stage;let x=0;
  if(st==='arena'){{const d=B.x-H.x;x=Math.abs(d)>1.5?Math.sign(d):0;if(Math.abs(d)<2.3)QA.press('hit');for(const r of G.rocks)if(r.k==='shot'&&Math.abs(r.x-H.x)<4)QA.press(Math.random()<.5?'dash':'jump');for(const m of G.marks)if(Math.abs(m.x-H.x)<1.4)x=Math.sign(H.x-m.x)||1}}
  if(st==='slide'){for(const r of G.rocks)if((r.k==='ob'||r.k==='slab')&&r.x-H.x>0&&r.x-H.x<3.2)QA.press(r.k==='slab'?'dash':'jump');x=1;if(B.x-H.x<3)QA.press('hit')}
  if(st==='bridge'){x=1;for(const g of G.gaps)if(g[0]-H.x>0&&g[0]-H.x<1.6)QA.press('jump')}
  if(st==='map')QA.press('hit');
  if(st==='sky'){const d=B.x-H.x;if(B.st==='sphere'){x=Math.sign(-6-H.x)*(Math.abs(-6-H.x)>.5?1:0);for(const r of G.rocks)if(r.k==='shot'&&Math.abs(r.x-H.x)<2.5)QA.press('hit')}else{x=Math.abs(d)>1.5?Math.sign(d):0;if(Math.abs(d)<2.3)QA.press('hit')}}
  if(G.unl.ring){if(H.st!=='hold'&&H.energy>=100&&G.unl.col&&Math.random()<.3)QA.press('ring');else if(H.st!=='hold'&&H.energy>60&&Math.random()<.04)QA.hold('ring',1);else if(H.st==='hold'&&(Math.random()<.05||H.energy<5))QA.hold('ring',0)}
  QA.setX(x);return{st,h:Math.round(H.hp),b:Math.round(B.hp),x:+H.x.toFixed(1),err:window.__err||0}});
 if(!globalThis.lg||Date.now()-globalThis.lg>15000){globalThis.lg=Date.now();console.log('..',JSON.stringify(s))}
 if(!seen[s.st]){seen[s.st]=Date.now()-t0;await p.screenshot({path:`${out}/${String(shots++).padStart(2,'0')}-${s.st}.png`});console.log('stage',s.st,(seen[s.st]/1000).toFixed(1)+'s',JSON.stringify(s))}
 if(s.st==='end'){await p.waitForTimeout(2500);await p.screenshot({path:`${out}/${String(shots++).padStart(2,'0')}-end2.png`});break}
 await p.waitForTimeout(100)}
const fin=await p.evaluate(()=>({stage:QA.G.stage,win:QA.G.win,err:window.__err||0,open:[...QA.G.open]}));
console.log('FINAL',JSON.stringify(fin));console.log(errs.slice(0,8).join('\n'));await b.close();
