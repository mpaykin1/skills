const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),{spawn}=require('child_process'),path=require('node:path'),fs=require('node:fs');
(async()=>{const srv=spawn('python',['-m','http.server','18771','--bind','127.0.0.1','--directory',path.resolve('candidate')],{stdio:'ignore'});let b;try{
 b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const net=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)net.push([r.status(),new URL(r.url()).pathname])});
 let before=true;
 await p.route('http://127.0.0.1:18771/',async r=>{let h=fs.readFileSync(before?'triage/owner-working.html':'candidate/index.html','utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/','./vendor/three/');await r.fulfill({contentType:'text/html; charset=utf-8',body:h});});
 const ready=()=>p.locator('#btnStart').waitFor({timeout:45000});
 const click=async()=>{await p.locator('#btnStart').tap();await p.waitForFunction(()=>window.__isle?.G.state==='play');};
 await p.goto('http://127.0.0.1:18771/',{waitUntil:'domcontentloaded'});await ready();await click();
 const cd=await p.context().newCDPSession(p); const tap=(type,points)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const pt=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2});
 async function lost(expected){
   await p.evaluate(()=>document.querySelector('canvas').addEventListener('gotpointercapture',e=>{window.qaId=e.pointerId},{once:true}));
   await tap('touchStart',[pt(85,590,4)]);await tap('touchMove',[pt(140,590,4)]);
   await p.waitForFunction(()=>window.qaId&&document.querySelector('#stick')?.classList.contains('on'));
   await p.evaluate(()=>document.querySelector('canvas').releasePointerCapture(window.qaId));
   await tap('touchMove',[pt(146,590,4)]);await p.waitForTimeout(120);
   const visible=await p.evaluate(()=>document.querySelector('#stick')?.classList.contains('on'));
   assert.equal(visible,expected);await tap('touchEnd',[]);
 }
 await lost(true);console.log('before: losing capture leaves stick visible');
 before=false;await p.reload({waitUntil:'domcontentloaded'});await ready();assert.match(await p.locator('#scrTitle').innerText(),/Under|and Above/i);await click();await lost(false);console.log('after: capture loss releases stick');
 const first=await p.evaluate(()=>{const i=window.__isle;i.player.hp=2;i.giveRelic('gull_feather');i.combat.arsenal=['fists','pistol'];i.combat.cur='pistol';i.combat.ammo.pistol=3;i.travel('sunken','dive');return i.G.biome});
 await p.waitForFunction(()=>window.__isle?.G.biome==='sunken',{},{timeout:18000});
 await p.waitForTimeout(1500);
 const save=await p.evaluate(async()=>{const v=(await bridge.storage.get(['under_above_v1']))[0];return typeof v==='string'?JSON.parse(v):v});
 assert.equal(save.run.biome,'sunken');assert.equal(save.run.hp,2);assert.deepEqual(save.run.arsenal,['fists','pistol']);assert.deepEqual(save.run.relics,['gull_feather']);assert.equal(save.run.ammo.pistol,3);
 await p.reload({waitUntil:'domcontentloaded'});await ready();await click();
 const reloaded=await p.evaluate(()=>{const i=window.__isle;return [i.G.biome,i.player.hp,i.combat.cur,i.uw.homeBiome,i.combat.ammo.pistol,i.held]});assert.deepEqual(reloaded,['sunken',2,'pistol',first,3,['gull_feather']]);
 await p.evaluate(()=>{const i=window.__isle;i.player.pos.y=18.28;i.player.vel.y=0;});const jump=await p.locator('#btnJump').boundingBox();await tap('touchStart',[pt(jump.x+jump.width/2,jump.y+jump.height/2,7)]);await p.waitForFunction(old=>window.__isle?.G.biome===old,first,{timeout:18000});await tap('touchEnd',[]);
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(500);assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(net.length,0,JSON.stringify(net));console.log(JSON.stringify({first,reloaded,return:true,net,errors}));
 }catch(e){console.error(e);process.exitCode=1}finally{if(b)await b.close();srv.kill()}})();
