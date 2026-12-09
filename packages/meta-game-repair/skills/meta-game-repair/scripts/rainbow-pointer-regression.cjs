const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const [folder,w,h,engine='chromium',lang='en']=process.argv.slice(2);
const [width,height]=[+w,+h],port=process.env.PORT||8057,origin='http://127.0.0.1:'+port;
const P=(x,y,id)=>({x,y,id,radiusX:4,radiusY:4,force:1});
(async()=>{
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
try{
 const c=await browser.newContext({viewport:{width,height},hasTouch:engine==='chromium',locale:lang==='ru'?'ru-RU':'en-US'});
 const errors=[],missing=[],p=await c.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
 await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await p.goto(origin+'/'+folder+'/index.html');
 await p.waitForFunction(()=>window.__rr?.n===28&&window.bridge);
 const state=()=>p.evaluate(()=>__rr.state);
 const label=await p.locator('#nmT').innerText();
 const init=await p.evaluate(()=>({revision:THREE.REVISION,lang:document.documentElement.lang,n:__rr.n}));
 if(lang==='ru')assert.match(label,/Велосипедист/);else assert.match(label,/Cyclist/);
 const use=id=>engine==='webkit'?p.locator('#'+id).click():p.locator('#'+id).tap();
 await use('bNext');assert.equal(await p.locator('#nmI').innerText(),'2 / 28');
 await use('bRide');await p.waitForFunction(()=>__rr.state.mode==='ride'&&__rr.state.S>0);
 const audioOn=(await state()).audio;
 assert.equal(audioOn,1);
 await use('bMute');await p.waitForFunction(()=>__rr.state.audio===0&&__rr.state.muted);
 const s=(await state()).S;await p.waitForFunction(s=>__rr.state.S>s+1,s);
 let evidence={};
 if(engine==='chromium'){
  const cdp=await c.newCDPSession(p), send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await p.evaluate(()=>{window.__ev=[];for(const k of ['pointerdown','pointerup','gotpointercapture','lostpointercapture','pointercancel'])document.addEventListener(k,e=>{if(e.target.id==='c')__ev.push([k,e.pointerId])},true)});
  const left=P(width*.24,height*.61,2), lm=P(width*.19,height*.61,2), ln=P(width*.17,height*.61,2);
  const right=P(width*.67,height*.61,7), rm=P(width*.73,height*.61,7);
  await send('touchStart',[left]);await send('touchMove',[lm]);
  await p.waitForFunction(()=>__rr.state.steer<-.2);
  const first=await state();
  await send('touchStart',[right]);await send('touchMove',[lm,rm]);const two=await state();
  await send('touchEnd',[rm]);const secondUp=await state();
  if(folder==='trial'){
   assert.equal(two.pointer,first.pointer);assert.equal(secondUp.pointer,first.pointer);
  }else {assert.notEqual(two.pointer,first.pointer);assert.equal(secondUp.pointer,null);}
  // Restart a single actual drag and explicitly relinquish real capture without pointerup.
  await send('touchEnd',[]);
  await send('touchStart',[left]);await send('touchMove',[lm]);
  await p.waitForFunction(()=>__rr.state.pointer!==null&&__rr.state.steer<-.2);
  const lostId=(await state()).pointer;
  await p.evaluate(id=>document.querySelector('#c').releasePointerCapture(id),lostId);
  await send('touchMove',[ln]);
  await p.waitForFunction(id=>__ev.some(r=>r[0]==='lostpointercapture'&&r[1]===id),lostId);
  const lost=await state();
  assert.equal(lost.pointer,folder==='trial'?null:lostId);
  if(folder==='trial')await p.waitForFunction(()=>Math.abs(__rr.state.steer)<.15);
  await send('touchCancel',[]);await send('touchStart',[right]);await send('touchMove',[rm]);
  await p.waitForFunction(()=>__rr.state.steer>.15);
  await send('touchEnd',[]);await p.waitForFunction(()=>__rr.state.pointer===null);
  evidence={first:first.pointer,two:two.pointer,secondUp:secondUp.pointer,lost:lost.pointer,id:lostId};
 }else {
  await p.keyboard.down('ArrowRight');await p.waitForFunction(()=>__rr.state.steer>.15);await p.keyboard.up('ArrowRight');
  evidence={keyboard:true};
 }
 await p.locator('#bBack').click();await p.waitForFunction(()=>__rr.state.mode==='gal');
 // Saved via real local SDK on button action. Reload must recover both mute and the record.
 const old=(await state()).best;
 await p.waitForTimeout(500);
 await p.reload();await p.waitForFunction(()=>__rr.state.muted&&__rr.state.best>0);
 const restored=await state();
 assert(restored.best>=old-1);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({folder,engine,init,label,audioOn,evidence,restored:{muted:restored.muted,best:restored.best},errors,missing}));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
