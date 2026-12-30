// бот «Оживить»: node test/anim.mjs build/bend-sketch.html outdir  (Chromium: CHROME=путь, по умолчанию /tmp/chromium)
import { chromium } from 'playwright';import fs from 'fs';
const file=process.argv[2],out=process.argv[3]||'shots-anim';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME||'/tmp/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--in-process-gpu']});
const mobile=process.env.MOBILE==='1',VW=mobile?390:1280,VH=mobile?844:800;
const ctx=await b.newContext(mobile?{viewport:{width:VW,height:VH},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:VW,height:VH}});
const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+': '+m.text())});p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.addInitScript(()=>{window.__gls=[];const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){const g=o.call(this,t,a);if(g&&/webgl/.test(t)&&!window.__gls.some(z=>z.g===g))window.__gls.push({g,x:g.getExtension('WEBGL_lose_context')});return g;};
  for(const n of['t','P','g','W','H','S','R','G','M4','V3','MX','A','B'])if(!(n in window))window[n]={busy:1};});
await p.goto('file://'+fs.realpathSync(file));
const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}/${n}.png`});
const strip=async(n,k,gap)=>{for(let i=0;i<k;i++){await shot(`${n}-${i}`);await W(gap);}};
await W(5000);
// 1) существо: кости
await E(()=>BendSketchForge.creature());await W(5500);await E(()=>BendSketchForge.view(0,.08,4.8));await W(1200);
await E(()=>BendSketchForge.anim('bones'));await W(2500);console.log('rig',JSON.stringify(await E(()=>BendSketchForge.rig())));await shot('01-creature-bones');
await E(()=>BendSketchForge.anim('bones'));
// 2) движения
for(const [m,view,gap] of [['breathe',[.25,.12,4.8],900],['walk',[.95,.18,4.8],260],['wave',[.15,.1,4.8],330],['dance',[.3,.12,4.8],420],['look',[.2,.1,4.8],1300]]){
  await E(a=>{BendSketchForge.anim(a[0]);BendSketchForge.view(...a[1]);},[m,view]);await W(2200);console.log(m,JSON.stringify(await E(()=>BendSketchForge.animState())),JSON.stringify(await E(()=>BendSketchForge.state())));await strip('02-'+m,4,gap);}
// 3) замри
await E(()=>BendSketchForge.anim('still'));await W(3000);console.log('still',JSON.stringify(await E(()=>BendSketchForge.animState())));await shot('03-still');
// 4) рисую пальцем: человечек одной линией
if(!mobile){await E(()=>BendSketchForge.clear());await W(500);await E(()=>BendSketchForge.view(0,.15,4.6));await W(800);
  const g=[[0,1],[.12,.96],[.16,.86],[.12,.76],[.08,.72],[.22,.7],[.5,.62],[.52,.55],[.24,.6],[.2,.42],[.32,.02],[.2,0],[.08,.36],[0,.38],[-.08,.36],[-.2,0],[-.32,.02],[-.2,.42],[-.24,.6],[-.52,.55],[-.5,.62],[-.22,.7],[-.08,.72],[-.12,.76],[-.16,.86],[-.12,.96]];
  const pts=[];for(let i=0;i<g.length;i++){const a=g[i],c=g[(i+1)%g.length];for(let s=0;s<6;s++){const t=s/6;pts.push([VW/2+(a[0]+(c[0]-a[0])*t)*330,VH*.9-(a[1]+(c[1]-a[1])*t)*560]);}}
  await p.click('#bar button[data-t="contour"]');await p.mouse.move(...pts[0]);await p.mouse.down();for(const q of pts)await p.mouse.move(q[0],q[1],{steps:1});await p.mouse.move(...pts[0]);await p.mouse.up();await W(2500);
  console.log('drawn',JSON.stringify(await E(()=>BendSketchForge.state())));
  // значки: открыть ряд движений, выбрать ходьбу
  await p.click('#bar button[data-t="anim"]');await W(600);await shot('04-icons');await p.click('#anim button[data-m="bones"]');await p.click('#anim button[data-m="walk"]');await W(1500);
  console.log('stick rig',JSON.stringify(await E(()=>BendSketchForge.rig())));await E(()=>BendSketchForge.view(.9,.2,4.8));await W(1500);await strip('05-stick-walk',4,250);
  await p.click('#bar button[data-t="anim"]');await p.click('#anim button[data-m="wave"]');await W(2000);await E(()=>BendSketchForge.view(.1,.12,4.8));await W(1000);await strip('06-stick-wave',3,350);
  // штрих по форме — фигура замирает, потом снова двигается
  await p.click('#bar button[data-t="ridge"]');await p.mouse.move(VW/2-40,VH*.62);await p.mouse.down();for(let i=0;i<10;i++){await p.mouse.move(VW/2-40+i*8,VH*.62-i*2);await W(40);}
  console.log('hold',JSON.stringify(await E(()=>BendSketchForge.animState())));await p.mouse.up();await W(1800);console.log('after',JSON.stringify(await E(()=>BendSketchForge.animState())));
  // приклеенный патч: шляпа поверх головы идёт за головой
  await p.click('#bar button[data-t="contour"]');await E(()=>BendSketchForge.view(0,.15,4.8));await W(1500);
  const hx=VW/2,hy=VH*.9-.9*560;const hat=[[hx,hy]];for(let i=0;i<=36;i++){const a=i/36*6.283+1.5708;hat.push([hx+Math.cos(a)*62,hy-34+Math.sin(a)*34]);}hat.push([hx,hy]);
  await p.mouse.move(...hat[0]);await p.mouse.down();for(const q of hat)await p.mouse.move(q[0],q[1]);await p.mouse.up();await W(2500);console.log('hat',JSON.stringify(await E(()=>BendSketchForge.rig())));
  await p.click('#bar button[data-t="anim"]');await p.click('#anim button[data-m="look"]');await W(2500);await strip('07-hat-look',3,1200);}
// 5) экспорт живой модели
const g=await E(()=>BendSketchForge.animGLB());if(g){fs.writeFileSync(`${out}/alive.glb`,Buffer.from(g,'base64'));console.log('anim glb bytes',Buffer.from(g,'base64').length);}
// 6) потеря видеокарты во время танца
await E(()=>BendSketchForge.anim('dance'));await W(1500);
for(let k=0;k<2;k++){const n=await E(()=>{let n=0;for(const z of window.__gls)if(z.x&&z.g.canvas.isConnected&&!z.g.isContextLost()){z.x.loseContext();n++;}return n;});await W(3000);console.log('lost',n,JSON.stringify(await E(()=>BendSketchForge.state())),JSON.stringify(await E(()=>BendSketchForge.animState())));await shot('08-after-lost-'+k);}
// 7) пример из меню
await p.click('#mbtn');await W(400);await shot('09-menu');await p.click('#menu button:has-text("существо оживает")');await W(8000);await E(()=>BendSketchForge.view(.7,.15,4.8));await W(800);console.log('alive',JSON.stringify(await E(()=>BendSketchForge.animState())));await strip('10-alive',2,300);
console.log('errors',errs.length);errs.slice(0,20).forEach(e=>console.log(' ',e.slice(0,400)));
await b.close();
