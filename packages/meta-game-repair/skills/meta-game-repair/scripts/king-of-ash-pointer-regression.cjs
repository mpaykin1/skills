const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const [folder,w,h,engine='chromium',language='en']=process.argv.slice(2);
const width=+w,height=+h,port=process.env.PORT||8070,origin='http://127.0.0.1:'+port;
const P=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
(async()=>{
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
try{
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:.85,hasTouch:engine==='chromium',locale:language==='ru'?'ru-RU':'en-US'});
 const page=await c.newPage();const errors=[],bad=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.url())});
 await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await page.goto(origin+'/'+folder+'/index.html');await page.waitForFunction(()=>window.__T?.input,undefined,{timeout:45000});
 const state=()=>page.evaluate(()=>__T.input);
 const lang=await page.locator('html').getAttribute('lang');
 assert.equal(lang,language); const inv=await page.evaluate(()=>({moves:Object.keys(__T.MOVES),assets:__T.input.assets}));
 assert.equal(inv.moves.length,15);assert.equal(inv.assets,34);
 const use=(id)=>engine==='webkit'?page.locator('#'+id).click():page.locator('#'+id).tap();
 await use('goTxt');await page.waitForFunction(()=>__T.input.mode==='game');
 let evidence={};
 if(engine==='chromium'){
  const s=await c.newCDPSession(page), send=(type,touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints});
  await page.evaluate(()=>{window.__touch=[];for(const k of ['pointerdown','gotpointercapture','lostpointercapture','pointercancel','pointerup'])document.addEventListener(k,e=>{if(e.target.id==='c')__touch.push([k,e.pointerId])},true);});
  const a=P(width*.47,height*.66,3),a2=P(width*.47+1,height*.66,3);
  await send('touchStart',[a]);await send('touchMove',[a2]);
  await page.waitForFunction(()=>__T.input.blocked===true);
  const id=(await state()).pointers[0];
  await page.evaluate(id=>document.querySelector('#c').releasePointerCapture(id),id);
  await send('touchMove',[P(width*.47+2,height*.66,3)]);
  await page.waitForFunction(i=>__touch.some(x=>x[0]==='lostpointercapture'&&x[1]===i),id);
  const lost=await state();
  assert.equal(lost.blocked,folder==='repo');
  assert.deepEqual(lost.pointers,folder==='repo'?[id]:[]);
  await send('touchCancel',[]);await page.waitForFunction(()=>__T.input.pointers.length===0);
  if(folder==='trial'){
   const r=P(width*.72,height*.63,5), rm=P(width*.72,height*.63-47,5), am=P(width*.47,height*.66-42,3);
   // Existing local test hook only sets the meter; every gesture is physical browser input.
   await page.evaluate(()=>__T.K.rage=100);
   await send('touchStart',[a]);await send('touchStart',[r]);await send('touchMove',[a2,rm]);
   const ids=(await state()).pointers;assert.equal(ids.length,2);
   await page.waitForFunction(i=>__touch.some(x=>x[0]==='gotpointercapture'&&x[1]===i),ids[1]);
   await page.evaluate(id=>document.querySelector('#c').releasePointerCapture(id),ids[1]);
   await send('touchMove',[P(width*.72,height*.63-61,5)]);
   await page.waitForFunction(i=>__touch.some(x=>x[0]==='lostpointercapture'&&x[1]===i),ids[1]);
   assert.deepEqual((await state()).pointers,[ids[0]]);
   await send('touchEnd',[P(width*.72,height*.63-61,5)]);await send('touchEnd',[]);
   await page.waitForFunction(()=>!__T.input.group);
   assert.equal((await state()).action,null);
   await Promise.all([send('touchStart',[a]),send('touchMove',[am]),send('touchEnd',[])]);
   try{await page.waitForFunction(()=>__T.K.mv==='backflip',undefined,{timeout:6500});}catch(e){console.error(await page.evaluate(()=>[__T.input,__T.K.down,__touch]));throw e;}
  }
  evidence={id,lost};
 }else {
  await page.keyboard.press('ArrowUp');await page.waitForFunction(()=>__T.K.mv==='backflip');evidence={keyboard:true};
 }
 // Browser-level menu, gallery, and real local Bridge save readback.
 await page.locator('#bGal').click(); await page.waitForFunction(()=>__T.input.mode==='gallery');
 await page.locator('#bNext').click();assert.match(await page.locator('#galName').innerText(),/2 \/ 34/);
 await page.locator('#bGal').click();await page.waitForFunction(()=>__T.input.mode==='game');
 await page.locator('#bSnd').click();assert.equal(await page.locator('#bSnd').getAttribute('aria-pressed'),'true');
 await page.evaluate(()=>bridge.storage.set(['best'],['73']));
 await page.reload();await page.waitForFunction(()=>__T.input.mode==='start');
 assert.match(await page.locator('#best').innerText(),/73/);
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
 console.log(JSON.stringify({folder,engine,lang,inv,evidence,errors,bad}));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
