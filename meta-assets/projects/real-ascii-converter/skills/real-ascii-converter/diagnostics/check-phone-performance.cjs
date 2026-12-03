// T7: paired, frozen-scene WebGL measurements; no changes to shipped game.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { chromium, webkit } = require('playwright-core');
const html = readFileSync(process.argv[2]);
const engine = process.argv[3] || 'chromium';
assert.ok(['chromium','webkit'].includes(engine));
const median = xs => { const s = [...xs].sort((a,b)=>a-b); return (s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2; };
const metrics = ['calls','programs','triangles','frameMs'];
const pairs = 8;
async function measure(browser, url, width, height) {
 const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[], external=[];
 try {
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route(/^https?:/,r=>r.request().url().startsWith(url)?r.continue():(external.push(r.request().url()),r.abort()));
  await page.addInitScript(({engine})=>{
   // Deliberately occupy legacy collision names before the game module executes.
   if(engine==='webkit') for(const name of ['t','P','g','W','H']) Object.defineProperty(window,name,{value:'T7:'+name,writable:true,configurable:true});
   const raf=window.requestAnimationFrame.bind(window);
   let frozen=false, pending=false, gl, active, current, links=[], drawTotal=0, live=null;
   window.requestAnimationFrame=cb=>raf(t=>{
    if(frozen){pending=true;return;}
    const before=drawTotal;cb(t);
    if(live&&drawTotal>before){
     if(live.last!==null&&t>live.last)live.intervals.push(t-live.last);
     live.last=t;
     if(live.intervals.length>=10){const done=live;live=null;done.resolve(done.intervals.slice(2));}
    }
   });
   const getContext=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    const c=getContext.call(this,type,...args);
    if(!c||!/^webgl/.test(type)||this.id!=='c'||c===gl)return c;
    gl=c;
    function wrap(obj,name,fn){if(typeof obj[name]!=='function')return;const original=obj[name].bind(obj);obj[name]=(...args)=>{fn(args);return original(...args);};}
    wrap(c,'useProgram',a=>{current=a[0];});
    const link=c.linkProgram.bind(c);
    c.linkProgram=p=>{link(p);if(!c.getProgramParameter(p,c.LINK_STATUS))links.push(c.getProgramInfoLog(p));};
    function draw(mode,count,instances=1){
     drawTotal++;
     if(!active)return;
     active.calls++;
     if(current)active.programSet.add(current);
     const n=mode===c.TRIANGLES?Math.floor(count/3):mode===c.TRIANGLE_STRIP||mode===c.TRIANGLE_FAN?Math.max(0,count-2):0;
     active.triangles+=n*instances;
    }
    wrap(c,'drawArrays',a=>draw(a[0],a[2]));
    wrap(c,'drawElements',a=>draw(a[0],a[1]));
    wrap(c,'drawRangeElements',a=>draw(a[0],a[3]));
    wrap(c,'drawArraysInstanced',a=>draw(a[0],a[2],a[3]));
    wrap(c,'drawElementsInstanced',a=>draw(a[0],a[1],a[4]));
    const ext=c.getExtension.bind(c),seen=new WeakSet();
    c.getExtension=name=>{
     const e=ext(name);if(!e||seen.has(e))return e;seen.add(e);
     if(name==='ANGLE_instanced_arrays'){
      wrap(e,'drawArraysInstancedANGLE',a=>draw(a[0],a[2],a[3]));
      wrap(e,'drawElementsInstancedANGLE',a=>draw(a[0],a[1],a[4]));
     }
     if(name==='WEBGL_multi_draw') for(const key of ['multiDrawArraysWEBGL','multiDrawElementsWEBGL','multiDrawArraysInstancedWEBGL','multiDrawElementsInstancedWEBGL']) {
      wrap(e,key,a=>{if(active)throw Error('Uninstrumented multi-draw: '+key);});
     }
     return e;
    };
    return c;
   };
   window.__t7={
    freeze(){frozen=true;},ready(){return pending;},
    live(ascii){
     if(live||frozen)throw Error('Invalid live sampling state');
     const toggle=document.querySelector('[aria-label="Графика ASCII"]');
     if(!toggle)throw Error('Missing toggle');
     if((toggle.getAttribute('aria-pressed')==='true')!==ascii)toggle.click();
     if(window.__realAscii.mode()!==(ascii?'replace':'original'))throw Error('Live mode mismatch');
     return new Promise(resolve=>{live={last:null,intervals:[],resolve};});
    },
    sample(ascii){
     const toggle=document.querySelector('[aria-label="Графика ASCII"]');
     if(!gl||!toggle||!window.__realAscii?.captureView)throw Error('Missing accepted island diagnostics');
     if((toggle.getAttribute('aria-pressed')==='true')!==ascii)toggle.click();
     const mode=window.__realAscii.mode();if(mode!==(ascii?'replace':'original'))throw Error('Mode did not switch');
     const g=window.__isle;
     const state=()=>JSON.stringify([g.G.time,g.player.pos.toArray(),g.camera.position.toArray(),g.camera.quaternion.toArray()]);
     const before=state();gl.finish();
     active={calls:0,triangles:0,programSet:new Set()};
     const start=performance.now();
     try{
      window.__realAscii.captureView(false);gl.finish();
      return {mode,calls:active.calls,triangles:active.triangles,programs:active.programSet.size,frameMs:performance.now()-start,before,after:state(),glError:gl.getError(),links:[...links],canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],globals:engine==='webkit'?['t','P','g','W','H'].map(n=>window[n]):[]};
     }finally{active=null;}
    }
   };
  },{engine});
  await page.goto(url,{timeout:120000});
  await page.locator('#btnStart').tap({timeout:120000});
  await page.getByRole('button',{name:'Пропустить заставку'}).tap({timeout:120000});
  await page.waitForFunction(()=>window.__isle?.G.state==='play'&&window.__isle.G.fade>.99,null,{timeout:120000});
  // Measure real frame cadence separately (same page, stationary inputs; world animation continues).
  const live={original:[],ascii:[]};
  for(const mode of [false,true,true,false]){
   const batch=await page.evaluate(mode=>window.__t7.live(mode),mode);
   assert.equal(batch.length,8);
   live[mode?'ascii':'original'].push(...batch);
  }
  await page.evaluate(()=>window.__t7.freeze());
  await page.waitForFunction(()=>window.__t7.ready(),null,{polling:100,timeout:120000});
  const sample=mode=>page.evaluate(mode=>window.__t7.sample(mode),mode);
  // Warm both shader caches, then alternate order to limit thermal/order bias.
  for(let i=0;i<3;i++){await sample(false);await sample(true);}
  const original=[],ascii=[];
  for(let i=0;i<pairs;i++){
   const first=i%2===0;
   const a=await sample(first),b=await sample(!first);
   for(const x of [a,b]){
    assert.equal(x.before,x.after,'Diagnostic render advanced game');
    assert.equal(x.glError,0);assert.deepEqual(x.links,[]);
    for(const k of metrics)assert.ok(Number.isFinite(x[k])&&x[k]>0,'Invalid '+k);
    if(engine==='webkit')assert.deepEqual(x.globals,['t','P','g','W','H'].map(n=>'T7:'+n));
    (x.mode==='replace'?ascii:original).push(x);
   }
   assert.equal(a.before,b.before,'Different scene state');assert.deepEqual(a.canvas,b.canvas);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const result={engine,width,height,pairs,kind:'matched synchronous render wall time including GPU finish plus separate live frame cadence',metrics:{}};
  for(const k of metrics){
   const o=median(original.map(x=>x[k])),a=median(ascii.map(x=>x[k]));
   result.metrics[k]={original:o,ascii:a,overhead:a/o-1,pass:a<=o*1.15};
  }
  const liveOriginal=median(live.original),liveAscii=median(live.ascii);
  assert.ok(liveOriginal>0&&liveAscii>0);
  result.metrics.liveFrameMs={original:liveOriginal,ascii:liveAscii,overhead:liveAscii/liveOriginal-1,pass:liveAscii<=liveOriginal*1.15,samplesPerMode:live.original.length};
  result.pass=Object.values(result.metrics).every(m=>m.pass);
  console.log(JSON.stringify(result));
  return result;
 }finally{await page.close();}
}
(async()=>{
 const server=createServer((_,res)=>res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html));
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
 let browser;
 try{
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const results=[];
  for(const [w,h] of [[390,844],[844,390]])results.push(await measure(browser,'http://127.0.0.1:'+server.address().port+'/',w,h));
  assert.ok(results.every(x=>x.pass),'ASCII exceeds 15% in at least one metric');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
