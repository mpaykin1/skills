// бот: node test/bot.mjs build/bend-sketch.html outdir  (Chromium из @sparticuz/chromium или CHROME=путь)
import { chromium } from 'playwright';import fs from 'fs';
const file=process.argv[2],out=process.argv[3]||'shots';fs.mkdirSync(out,{recursive:true});
const exe=process.env.CHROME||'/tmp/chromium';
const b=await chromium.launch({executablePath:exe,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--in-process-gpu']});
const mobile=process.env.MOBILE==='1';
const ctx=await b.newContext(mobile?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"}:{viewport:{width:1280,height:800}});
const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+': '+m.text())});p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.addInitScript(()=>{window.__gls=[];const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){const g=o.call(this,t,a);if(g&&/webgl/.test(t)&&!window.__gls.some(z=>z.g===g))window.__gls.push({g,x:g.getExtension('WEBGL_lose_context')});return g;};
  for(const n of['t','P','g','W','H','S','R','G','M4','V3'])if(!(n in window))window[n]={busy:1};});
await p.goto('file://'+fs.realpathSync(file));
const st=()=>p.evaluate(()=>window.BendSketchForge&&window.BendSketchForge.state());
const shot=async n=>{await p.screenshot({path:`${out}/${n}.png`});};
await p.waitForTimeout(6000);console.log('demo',JSON.stringify(await st()));await shot('01-demo');
await p.evaluate(()=>BendSketchForge.view(.9,.35));await p.waitForTimeout(1500);await shot('02-demo-side');
// рисую мышью: новый контур рядом
if(!mobile){const W=1280,H=800;await p.mouse.move(W*.75+90,H*.3);await p.mouse.down();for(let i=0;i<=40;i++){const a=i/40*6.283;await p.mouse.move(W*.75+Math.cos(a)*90,H*.3+Math.sin(a)*60);}await p.mouse.up();await p.waitForTimeout(1500);await shot('03-draw');}
console.log('drawn',JSON.stringify(await st()));
const glb=await p.evaluate(()=>{const b=BendSketchForge.glb();return b?b.byteLength:0});console.log('glb bytes',glb);const z=await p.evaluate(()=>BendSketchForge.pack());fs.writeFileSync(`${out}/model.zip`,Buffer.from(z,'base64'));console.log('stl bytes',await p.evaluate(()=>BendSketchForge.stl()));
await p.evaluate(()=>BendSketchForge.sample());await p.waitForTimeout(5000);console.log('sample',JSON.stringify(await st()));await shot('04-sample');
await p.evaluate(()=>BendSketchForge.view(.75,.45,4.2));await p.waitForTimeout(1800);await shot('05-sample-side');
const ba=await p.evaluate(()=>BendSketchForge.ba());if(ba){fs.writeFileSync(`${out}/06-before.png`,Buffer.from(ba[0].split(',')[1],'base64'));fs.writeFileSync(`${out}/06-after.png`,Buffer.from(ba[1].split(',')[1],'base64'));}
await p.evaluate(()=>BendSketchForge.creature());await p.waitForTimeout(5000);console.log('creature',JSON.stringify(await st()));await p.evaluate(()=>BendSketchForge.view(0,.1,4.6));await p.waitForTimeout(1500);await shot('07-creature');
await p.evaluate(()=>BendSketchForge.view(1.1,.25,4.6));await p.waitForTimeout(1800);await shot('08-creature-side');
const ba2=await p.evaluate(()=>BendSketchForge.ba());if(ba2){fs.writeFileSync(`${out}/09-before.png`,Buffer.from(ba2[0].split(',')[1],'base64'));fs.writeFileSync(`${out}/09-after.png`,Buffer.from(ba2[1].split(',')[1],'base64'));}
// потеря видеокарты без restore
for(let k=0;k<2;k++){const n=await p.evaluate(()=>{let n=0;for(const z of window.__gls)if(z.x&&z.g.canvas.isConnected&&!z.g.isContextLost()){z.x.loseContext();n++;}return n;});await p.waitForTimeout(3000);console.log('lost',n,JSON.stringify(await st()));await shot('10-after-lost-'+k);}
console.log('errors',errs.length);errs.slice(0,15).forEach(e=>console.log(' ',e.slice(0,300)));
await b.close();
