const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [name,w0,h0,engine='chromium']=process.argv.slice(2);const width=+w0,height=+h0;
const P=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
(async()=>{
 const bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
 const b=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try{
 const c=await b.newContext({viewport:{width,height},hasTouch:engine==='chromium',locale:'en-US',deviceScaleFactor:.8});
 const port=process.env.PORT||8054;
 const origin='http://127.0.0.1:'+port;
 await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const p=await c.newPage(),errors=[],failed=[];
 p.on('pageerror',x=>errors.push(x.message));p.on('response',r=>{if(r.status()>=400)failed.push([r.url(),r.status()])});
 await p.goto(origin+'/'+name+'/index.html');
 await p.waitForFunction(()=>window.__G&&window.__STORE&&window.__PLATFORM,undefined,{timeout:45000});
 const inv=await p.evaluate(()=>({alt:__G.ALT.map(a=>a.i),moves:Object.keys(__G.MV).sort(),lang:__LANG,renderer:THREE.REVISION,sdk:!!bridge}));
 async function use(id){if(engine==='webkit')await p.locator('#'+id).click();else await p.locator('#'+id).tap();}
 await use('bNew');await p.waitForFunction(()=>__G.mode==='play');
 const state=()=>p.evaluate(()=>({x:__G.px,z:__G.pz,on:document.querySelector('#stick').classList.contains('on'),mv:__G.K.mv,mode:__G.mode}));
 if(engine==='webkit'){
  const before=await state();await p.keyboard.down('KeyW');await p.waitForFunction(z=>Math.abs(__G.pz-z)>.25,before.z);await p.keyboard.up('KeyW');const moved=await state();
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log(JSON.stringify({engine,inv,before,moved,errors,failed}));return;
 }
 const s=await c.newCDPSession(p),send=(type,touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints});
 await p.evaluate(()=>{window.__event=[];for(const k of ['pointerdown','gotpointercapture','lostpointercapture','pointercancel','pointerup'])document.addEventListener(k,e=>{if(e.target.id==='world')__event.push([k,e.pointerId])},true)});
 const a=P(width*.2,height*.55,4), m=P(width*.2,height*.48,4), n=P(width*.2,height*.47,4);
 await send('touchStart',[a]);await send('touchMove',[m]);await p.waitForFunction(()=>__event.some(x=>x[0]==='gotpointercapture'));
 await p.waitForTimeout(250);const held=await state();
 const id=await p.evaluate(()=>__event.find(x=>x[0]==='pointerdown')[1]);
 await p.evaluate(id=>document.getElementById('world').releasePointerCapture(id),id);
 await send('touchMove',[n]);
 await p.waitForFunction(id=>__event.some(x=>x[0]==='lostpointercapture'&&x[1]===id),id);
 const lost=await state();await p.waitForTimeout(370); const later=await state();
 assert.equal(held.on,true);
 assert.equal(lost.on,name==='repo');
 await send('touchEnd',[]);await p.waitForFunction(()=>!document.querySelector('#stick').classList.contains('on'));
 await send('touchStart',[a]);await send('touchMove',[m]);assert.equal((await state()).on,true);
 await send('touchCancel',[]);await p.waitForFunction(()=>!document.querySelector('#stick').classList.contains('on'));
 if(name==='trial'){
  const first=P(width*.72,height*.52,8), mid=P(width*.72,height*.39,8), last=P(width*.72,height*.35,8);
  const lostEvents=()=>p.evaluate(()=>__event.filter(x=>x[0]==='lostpointercapture').length);
  const prevLost=await lostEvents();
  await send('touchStart',[first]);await send('touchMove',[mid]);
  const owned=await p.evaluate(()=>__event.filter(x=>x[0]==='pointerdown').at(-1)[1]);
  await p.evaluate(id=>document.getElementById('world').releasePointerCapture(id),owned);
  await send('touchMove',[last]);
  await p.waitForFunction(n=>__event.filter(x=>x[0]==='lostpointercapture').length>n,prevLost);
  assert.equal((await state()).mv,null);
  await send('touchEnd',[]);
  await send('touchStart',[first]);await send('touchMove',[last]);await send('touchEnd',[]);
  await p.waitForFunction(()=>__G.K.mv==='backflip');
 }
 await use('bPause');await p.waitForFunction(()=>__G.mode==='pause');await use('bResume');await p.waitForFunction(()=>__G.mode==='play');
 if(name==='trial'){
  // Exercise the actual local Bridge storage path, in this disposable browser profile only.
  await p.evaluate(()=>__STORE.set(JSON.stringify({lit:__G.ALT.map(()=>false),guard:__G.ALT.map(()=>false),mem:2,gold:78,cp:-1,seen:0,kills:0,ended:false})));
  await p.waitForTimeout(350);
  await p.reload();
  await p.waitForFunction(()=>!!window.__G);
  await use('bCont');
  const restored=await p.evaluate(()=>__G.state);
  assert.equal(restored.memories,2);
  assert.equal(restored.mode,'play');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 console.log(JSON.stringify({engine,inv,held,lost,later,errors,failed},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
