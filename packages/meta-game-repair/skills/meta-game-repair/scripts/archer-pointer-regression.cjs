const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { execFileSync }=require('node:child_process');
const width=Number(process.argv[3]||390),height=Number(process.argv[4]||844);
const p=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
(async()=>{
 const bin=require(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
 const br=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try {
 const context=await br.newContext({viewport:{width,height},hasTouch:true}); const page=await context.newPage(); const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8033/')?r.continue():r.abort());
 await page.goto('http://127.0.0.1:8033/'+process.argv[2]+'/index.html');
 await page.waitForFunction(()=>Boolean(window.__A));
 const inv=await page.evaluate(()=>window.__INV());
 const button=await page.evaluate(()=>{if(window.__A.G.mode!=='menu')return null;const r=document.querySelector('#bPlay').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});
 if(button) await page.touchscreen.tap(...button);
 await page.waitForFunction(()=>window.__A.G.mode==='play');
 const client=await context.newCDPSession(page);
 await page.evaluate(()=>{window.__touchLog=[];for(const k of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"]){window.addEventListener(k,e=>window.__touchLog.push([k,e.pointerId,Math.round(e.clientX),e.target.id]),true)}});
 const send=async(type,touchPoints)=>{ await client.send('Input.dispatchTouchEvent',{type,touchPoints}); await page.waitForTimeout(90);};
 const state=()=>page.evaluate(()=>{const {G}=window.__A;return {h:G.holding,x:G.aimNdc.x,y:G.aimNdc.y,cd:G.fireCD,phase:G.phase}});
 const a=p(width*.46,height*.53,10), b=p(width*.76,height*.69,12), bm=p(width*.80,height*.75,12), am=p(width*.50,height*.58,10);
 await send('touchStart',[a]); const first=await state();
 await send('touchStart',[a,b]);const secondDown=await state();
 await send('touchMove',[a,bm]);const secondMove=await state();
 await send('touchEnd',[bm]); const secondUp=await state();
 await send('touchMove',[am]); const firstMove=await state();
 await send('touchEnd',[]); const firstUp=await state();
 await send('touchStart',[a]); const newPress=await state();
 await send('touchCancel',[]); const cancelled=await state();
 const now=await page.evaluate(()=>window.__INV());
 assert.deepEqual(inv.lost,[]);assert.deepEqual(now.lost,[]);assert.equal(now.now,inv.now);assert.equal(now.now,22498);assert.deepEqual(errors,[]);
 assert(first.h&&!firstUp.h&&newPress.h&&!cancelled.h);
 const result={title:'Archer in the Fog',size:[width,height],first,secondDown,secondMove,secondUp,firstMove,firstUp,newPress,cancelled,registry:now.now,lost:now.lost,errors,events:await page.evaluate(()=>__touchLog)};
 console.log(JSON.stringify(result,null,2));
 if(process.argv[2]==='trial'){
  assert.equal(secondDown.x,first.x);assert.equal(secondMove.x,first.x);assert(secondUp.h);assert(Math.abs(firstMove.x)<.02);
 } else {assert(Math.abs(secondDown.x-first.x)>.3);assert(!secondUp.h);}
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
