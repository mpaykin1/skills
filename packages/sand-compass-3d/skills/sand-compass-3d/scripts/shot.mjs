import {launch} from './browser.mjs';
const file=process.argv[2],out=process.argv[3]||'/tmp/bot/out',vw=+(process.argv[4]||900),vh=+(process.argv[5]||520),plan=process.argv[6]||'arena:3';
import fs from 'fs';fs.mkdirSync(out,{recursive:true});
const b=await launch();
const ctx=await b.newContext({viewport:{width:vw,height:vh},deviceScaleFactor:vw<500?2:1,hasTouch:vw<500,isMobile:vw<500});
const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,300))});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.goto('file://'+file+'?qa'+(process.env.QS||''));await p.waitForTimeout(1500);
try{for(const step of plan.split(',')){const i=step.indexOf(':'),cmd=step.slice(0,i<0?step.length:i),arg=i<0?'':step.slice(i+1);
 if(cmd==='wait')await p.waitForTimeout(+arg*1000);
 else if(cmd==='shot'){await p.screenshot({path:`${out}/${arg}.png`});}
 else if(cmd==='go')await p.evaluate(s=>QA.go(s),arg);
 else if(cmd==='cam'){const [w,dx,dy,dz,ty]=arg.split('|');await p.evaluate(([w,dx,dy,dz,ty])=>{const o=w==='B'?QA.B:QA.H;QA.G.camO=w==='off'?null:{e:[o.x+dx,dy,dz],t:[o.x,ty,0]}},[w,+dx,+dy,+dz,+ty])}
 else if(cmd==='js')await p.evaluate(arg.replace(/~/g,','));
 else if(cmd==='fight'){const T=+arg;const t0=Date.now();while(Date.now()-t0<T*1000){await p.evaluate(()=>{const H=QA.H,B=QA.B;const d=B.x-H.x;QA.setX(Math.abs(d)>1.6?Math.sign(d):0);if(Math.abs(d)<2.2)QA.press('hit');if(Math.random()<.03)QA.press('jump');if(H.energy>=100&&Math.random()<.05)QA.hold("ring",1);if(QA.H.st==="hold"&&Math.random()<.08)QA.hold("ring",0)});await p.waitForTimeout(120)}}
}
}catch(e){console.log('STEPFAIL',e.message.split('\n')[0])}
const st=await p.evaluate(()=>window.QA&&({stage:QA.G.stage,hp:QA.H.hp,bhp:QA.B.hp,q:QA.R.q,cell:QA.R.cellW,err:window.__err||0,ok:QA.R.ok}));
console.log(JSON.stringify(st));console.log(errs.slice(0,10).join('\n'));await b.close();
