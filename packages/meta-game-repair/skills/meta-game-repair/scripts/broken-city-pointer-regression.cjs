const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'/opt/codex/cua_node/lib/node_modules/playwright');
const mode=process.argv[2], width=Number(process.argv[3]||390),height=Number(process.argv[4]||844),engine=process.argv[5]||'chromium';
const P=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
(async()=>{
 const bin=require(process.env.CHROMIUM_MODULE||'./node/node_modules/@sparticuz/chromium');
 const br=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try{
 const c=await br.newContext({viewport:{width,height},hasTouch:engine!=='webkit'});
 const page=await c.newPage();const errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',e=>{if(e.status()>=400)missing.push([e.url(),e.status()])});
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8036/')?r.continue():r.abort());
 await page.goto('http://127.0.0.1:8036/'+mode+'/index.html');
 await page.waitForFunction(()=>window.__G,undefined,{timeout:45000});
 await page.waitForFunction(()=>!document.querySelector('#loader'));
 if(await page.evaluate(()=>window.__G.G.state==='title')){
  const b=await page.locator('#playBtn').boundingBox(); if(engine==='webkit')await page.mouse.click(b.x+b.width/2,b.y+b.height/2);else await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 }
 await page.waitForFunction(()=>window.__G.G.state==='play',undefined,{timeout:45000});
 const reg=await page.evaluate(()=>{const x=__INV();return {rows:x.now,lost:x.lost,units:x.units,extras:x.extra,levels:__G.LEVELS.map(l=>[l.mode,l.goal]),sdk:!!window.bridge}});
 const state=()=>page.evaluate(()=>({z:__G.heroState.pos.z,speed:__G.heroState.vel.length(),joy:getComputedStyle(document.querySelector('#stickBase')).display, state:__G.G.state}));
 if(engine==='webkit'){
   const start=await state();await page.keyboard.down('KeyW');await page.waitForFunction(z=>Math.abs(__G.heroState.pos.z-z)>.15,start.z);await page.keyboard.up('KeyW');const moved=await state();
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log(JSON.stringify({engine,reg,start,moved,errors,missing}));return;
 }
 const r=await c.newCDPSession(page);
 await page.evaluate(()=>{window.__events=[];for(const k of ['pointerdown','pointermove','pointercancel','gotpointercapture','lostpointercapture']) document.addEventListener(k,e=>__events.push([k,e.pointerId,e.target.id]),true)});
 const a=P(width*.25,height*.72,3), m=P(width*.25,height*.65,3), n=P(width*.25,height*.64,3);
 const b=P(width*.70,height*.54,6), bm=P(width*.74,height*.54,6);
 const send=(type,touchPoints)=>r.send('Input.dispatchTouchEvent',{type,touchPoints});
 await send('touchStart',[a]);await send('touchMove',[m]);
 await page.waitForFunction(()=>__events.some(e=>e[0]==='gotpointercapture'&&e[2]==='c'));
 await send('touchStart',[b]); await send('touchMove',[m,bm]);await page.waitForTimeout(200);const active=await state();
 const releaseOwner=async i=>{
   const pid=await page.evaluate(i=>__events.filter(e=>e[0]==='pointerdown'&&e[2]==='c')[i][1],i);
   await page.evaluate(pid=>document.querySelector('#c').releasePointerCapture(pid),pid);
   return pid;
 };
 const bId=await releaseOwner(1);
 await send('touchMove',[m,P(width*.76,height*.54,6)]);
 await page.waitForFunction(i=>__events.some(e=>e[0]==='lostpointercapture'&&e[1]===i),bId);
 const camLost=await state();
 const aId=await releaseOwner(0);
 await send('touchMove',[n,P(width*.76,height*.54,6)]);
 await page.waitForFunction(i=>__events.some(e=>e[0]==='lostpointercapture'&&e[1]===i),aId);
 const lost=await state();await page.waitForTimeout(600);const delayed=await state();
 await send('touchCancel',[]);await page.waitForTimeout(60);const cleared=await state();
 await send('touchStart',[a]);await send('touchMove',[m]);const again=await state();await send('touchEnd',[]);const released=await state();
 const events=await page.evaluate(()=>__events);
 assert.equal(reg.levels.length,9); assert.deepEqual(reg.lost,[]);assert(reg.sdk); assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.equal(active.joy,'block');assert.equal(camLost.joy,'block');assert.equal(cleared.joy,'none');assert.equal(again.joy,'block');assert.equal(released.joy,'none');assert(aId!==bId);
 console.log(JSON.stringify({mode,engine,size:[width,height],reg,active,camLost,lost,delayed,cleared,again,released,events,errors,missing},null,2));
 if(mode==='trial')assert.equal(lost.joy,'none');else assert.equal(lost.joy,'block');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
