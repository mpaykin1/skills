const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),{spawn}=require('child_process'),path=require('node:path'),fs=require('node:fs');
(async()=>{const srv=spawn('python',['-m','http.server','18773','--bind','127.0.0.1','--directory',path.resolve('candidate')],{stdio:'ignore'});let b;try{
 b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const net=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)net.push([r.status(),new URL(r.url()).pathname])});
 let before=true;
 await p.route('http://127.0.0.1:18773/',async r=>{let h=fs.readFileSync(before?'owner/index.html':'candidate/index.html','utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/','./vendor/three/');await r.fulfill({contentType:'text/html; charset=utf-8',body:h});});
 const ready=()=>p.locator('#btnStart').waitFor({timeout:45000});
 const click=async()=>{await p.locator('#btnStart').tap();await p.waitForFunction(()=>window.__isle?.G.state==='play');};
 await p.goto('http://127.0.0.1:18773/',{waitUntil:'domcontentloaded'});await ready();await click();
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
 before=false;await p.reload({waitUntil:'domcontentloaded'});await ready();assert.match(await p.locator('#scrTitle').innerText(),/Twilight|Isle/i);await click();await lost(false);console.log('after: capture loss releases stick');

 await p.evaluate(()=>{const i=window.__isle;i.G.play=37;i.win();});
 await p.waitForFunction(()=>window.__isle?.G.state==='victory');
 await p.waitForTimeout(450);
 const raw=await p.evaluate(async()=>{const v=(await bridge.storage.get(['isle_save']))[0];return typeof v==='string'?JSON.parse(v):v});
 assert.ok(Object.keys(raw).some(k=>k.startsWith('isle.best.')&&Number(raw[k])>=37));
 await p.reload({waitUntil:'domcontentloaded'});await ready(); assert.ok(await p.evaluate(()=>window.__isle.G.best>=37));
 const worldNames=await p.evaluate(()=>window.__isle.registry().biomes);
 assert.deepEqual(worldNames.sort(),['ashen','dusk','frost']);
 await p.locator('#pickBiome button').filter({hasText:/Icy Fjord/}).tap();
 await p.waitForFunction(()=>window.__isle?.G.biome==='frost');
 await p.locator('#pickBiome button').filter({hasText:/Ashen Path/}).tap();
 await p.waitForFunction(()=>window.__isle?.G.biome==='ashen');
 await click();await p.setViewportSize({width:844,height:390});await p.waitForTimeout(450);
 assert.deepEqual(errors,[]); assert.deepEqual(net,[]);console.log(JSON.stringify({worldNames,bestRestored:true,actualBiomeButtons:true,errors,net}));
 }catch(e){console.error(e);process.exitCode=1}finally{if(b)await b.close();srv.kill()}})();
