const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'/opt/codex/cua_node/lib/node_modules/playwright');
const mode=process.argv[2], width=Number(process.argv[3]||390),height=Number(process.argv[4]||844),engine=process.argv[5]||'chromium';
const P=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
(async()=>{
 const bin=require(process.env.CHROMIUM_MODULE||'./node/node_modules/@sparticuz/chromium');
 const br=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try{
 const c=await br.newContext({viewport:{width,height}, deviceScaleFactor:0.65,hasTouch:engine!=='webkit'});
 const page=await c.newPage();const errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',e=>{if(e.status()>=400)missing.push([e.url(),e.status()])});
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8038/')?r.continue():r.abort());
 await page.goto('http://127.0.0.1:8038/'+mode+'/index.html');
 await page.waitForFunction(()=>window.__G,undefined,{timeout:45000});
 await page.waitForFunction(()=>!document.querySelector('#loader'));
 if(await page.evaluate(()=>window.__G.G.state==='title')){
  const b=await page.locator('#playBtn').boundingBox(); if(engine==='webkit')await page.mouse.click(b.x+b.width/2,b.y+b.height/2);else await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 }
 await page.waitForFunction(()=>window.__G.G.state==='play',undefined,{timeout:45000});
 await page.evaluate(()=>window.__G.startGame(4,true)); // authored test entry; input thereafter is real
 await page.waitForFunction(()=>__G.G.state==='play'&&__G.G.cfg?.mode==='runner'&&__G.heroState.onGround);
 const cdp=await c.newCDPSession(page);
 const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const a=P(width*.72,height*.72,3), b=P(width*.72,height*.59,3);
 await page.evaluate(()=>{window.__runner=[];for(const k of ['pointerdown','pointerup','pointercancel'])document.addEventListener(k,e=>{if(e.target.id==='c')__runner.push([k,e.clientY,performance.now()])},true)});
 await send('touchStart',[a]);await send('touchMove',[b]);await send('touchCancel',[]);
 const cancel=await page.evaluate(()=>({air:!!__G.heroBody.userData.jump,ev:__runner}));
 // Candidate normal swipe still jumps, with the same gesture coordinates.
 let completed=null;
 if(mode==='trial'){
   await Promise.all([send('touchStart',[a]),send('touchMove',[b]),send('touchEnd',[])]);
   completed=await page.evaluate(()=>!!__G.heroBody.userData.jump);
   console.error(await page.evaluate(()=>__runner));
 }
 console.log(JSON.stringify({mode,cancel,completed,errors,missing}));
 assert.equal(cancel.air,mode==='repo');assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 if(mode==='trial')assert(completed);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
