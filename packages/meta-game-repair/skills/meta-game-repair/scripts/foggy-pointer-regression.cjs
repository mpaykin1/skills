const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const [dir,W,H,engine='chromium',lang='en']=process.argv.slice(2),width=+W,height=+H,port=process.env.PORT||8079;
const P=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2,force:1});
(async()=>{const b=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});try{
 const c=await b.newContext({viewport:{width,height},deviceScaleFactor:.8,hasTouch:engine==='chromium',locale:lang==='ru'?'ru-RU':'en-US'});
 const p=await c.newPage(),errs=[],bad=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});
 const origin='http://127.0.0.1:'+port+'/';
 await c.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await p.goto(origin+dir+'/index.html');await p.waitForFunction(()=>window.fogMoveState&&window.fogPlatform?.hasFrame&&window.EXT?.ready);
 await p.waitForFunction(l=>document.documentElement.lang===l,lang);
 if(engine==='webkit')await p.locator('#audio-start').click();else await p.locator('#audio-start').tap();
 await p.waitForFunction(()=>document.querySelector('#audio-start').style.display==='none');
 const state=()=>p.evaluate(()=>fogMoveState());
 const inv=await p.evaluate(()=>({models:Object.keys(EXT.debug.W).length,renderer:THREE.REVISION}));
 assert(inv.models>20);
 if(lang==='en')assert.match(await p.evaluate(()=>EXT.debug.W.fists.stat),/damage/);
 let proof={};
 if(engine==='chromium'){
  const cdp=await c.newCDPSession(p),send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await p.evaluate(()=>{window.__touch=[];for(const k of ['touchstart','touchcancel','touchend'])document.addEventListener(k,e=>__touch.push([k,Array.from(e.changedTouches,t=>t.identifier)]),true)});
  const box=await p.locator('#joy-base').boundingBox();assert(box&&box.width>25);
  const x=box.x+box.width/2,y=box.y+box.height/2;
  const a=P(x,y,3),m=P(x,y-43,3),r=P(width*.75,height*.42,7);
  const start=await state();
  await send('touchStart',[a]);await send('touchMove',[m]);
  await p.waitForFunction(()=>fogMoveState().active&&fogMoveState().y<-.7);
  const held=await state();
  await send('touchStart',[r]);await send('touchMove',[m,P(r.x+25,r.y,7)]);await send('touchEnd',[P(r.x+25,r.y,7)]);
  const otherEnd=await state();assert(otherEnd.active&&otherEnd.owner===held.owner);
  await send('touchCancel',[]);await p.waitForFunction(()=>__touch.some(e=>e[0]==='touchcancel'));
  const cancel=await state();assert.equal(cancel.active,dir==='repo');
  if(dir==='trial'){
    assert.equal(cancel.owner,null);assert.equal(cancel.y,0);
    await send('touchStart',[a]);await send('touchMove',[m]);await p.waitForFunction(()=>fogMoveState().y<-.5);
    await send('touchEnd',[]);await p.waitForFunction(()=>!fogMoveState().active&&fogMoveState().y===0);
  }
  proof={start,held,otherEnd,cancel};
 }else{
  const start=await state();await p.keyboard.down('KeyW');await p.waitForFunction(z=>Math.abs(fogMoveState().pz-z)>.15,start.pz);await p.keyboard.up('KeyW');proof={start,moved:await state()};
 }
 // Exercise actual locally installed Bridge storage, retaining the original save schema.
 await p.evaluate(()=>bridge.storage.set(['fog_awakening_save'],[JSON.stringify({v:1,inv:['fists'],cur:0,shards:[0],cabins:[],boss:false,medkits:2,ammo:4})]));
 await p.reload();await p.waitForFunction(()=>typeof shardCount!=='undefined'&&shardCount===1&&medkits===2&&ammo===4);
 assert.deepEqual(errs,[]);assert.deepEqual(bad,[]);
 console.log(JSON.stringify({engine,lang,inv,proof,errs,bad}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
