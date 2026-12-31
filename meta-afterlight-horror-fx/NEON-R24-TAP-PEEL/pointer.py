import asyncio,base64,hashlib,json,math,time,os
from pathlib import Path
from playwright.async_api import async_playwright
P=Path.cwd();sha=lambda b:hashlib.sha256(b).hexdigest()
build=json.loads(Path('build-receipt.json').read_text());cpu=json.loads(Path('tap-cpu-receipt.json').read_text());pre=json.loads(Path('tap-prereg-original.json').read_text())
base=P.parent/'neon-city-r21-tap-compat/NeonCityR21Tap.html';candidate=P/'NeonCityR24.html'
assert sha(base.read_bytes())==build['parentR21TapCompat'] and sha(candidate.read_bytes())==build['candidate']
assert sha(Path('tap-cpu-receipt.json').read_bytes())==pre['cpuSHA']
src='''async()=>{const a=[...window.__sourceRawRegions,window.__climberRaw,window.__wetMaskRaw,window.__facadeRaw,window.__forestRaw,window.__rubbleRaw,window.__rubbleMaps,window.__panelRaw,window.__neonGIRaw];return Promise.all(a.map(async b=>{const u=b instanceof Uint8Array?b:new Uint8Array(b);return [u.byteLength,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u))).map(x=>x.toString(16).padStart(2,'0')).join('')]}))}'''
cap='''async({camera,seek})=>{const q=__cityQA,c=document.getElementById('world');q.pause(true);if(camera)q.setCamera(...camera);if(seek!==null)q.seek(seek);const old=__cityFrames;q.step();let start=performance.now();while(__cityFrames===old){if(performance.now()-start>90000)throw Error('frame timeout');await new Promise(r=>requestAnimationFrame(r))}return {png:c.toDataURL('image/png').split(',')[1],direct:q.wetRead(false),mirror:q.wetRead(true),bloom:[q.bloomRead(false),q.bloomRead(true)],state:__cityState,housing:q.housingInfo(),zone:[q.zoneStats,q.zoneTriangles,q.zoneGPUBytes,q.zonePickBytes],hit:q.zoneInspect(),emitters:q.sparkEmitters,err:c.getContext('webgl2').getError()}}'''
async def capture(page,name,camera=None,seek=4):
 s=await page.evaluate(cap,dict(camera=camera,seek=seek));assert s['err']==0
 Path(name+'.png').write_bytes(base64.b64decode(s.pop('png')));s['pngSHA']=sha(Path(name+'.png').read_bytes())
 for k in ('direct','mirror','bloom','emitters','housing','zone'):s[k+'SHA']=sha(json.dumps(s.pop(k),sort_keys=True,separators=(',',':')).encode())
 return s
async def click(page,x,y,portrait):
 if portrait:await page.touchscreen.tap(x,y)
 else:await page.mouse.click(x,y)
async def drag(page,x,y,portrait):
 if portrait:
  c=await page.context.new_cdp_session(page);await c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});await c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+48,'y':y+12}]});await c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});await c.detach()
 else:
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+48,y+12,steps=4);await page.mouse.up()
async def startup(browser,path,wh,portrait):
 ctx=await browser.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1,has_touch=portrait,is_mobile=portrait)
 page=await ctx.new_page();err=[];net=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 t=time.monotonic();await page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000);await page.wait_for_function('window.__cityFrames>0||window.__cityFailure',timeout=240000)
 assert not await page.evaluate('window.__cityFailure||null')
 await page.evaluate('''()=>{const q=__cityQA;q.pause(true);q.setHousing(true);q.setHousingReflection(true);q.setHousingDebug(0);q.setRegions(true);q.setGpuSparks(true);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(true);q.setZoneReflect(true);q.setEffects(true,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI(true);q.setZoneDebug(0)}''')
 return ctx,page,err,net,time.monotonic()-t
async def center(page):
 r=await page.locator('#world').bounding_box();return r['x']+r['width']/2,r['y']+r['height']/2
def camera(r,portrait):
 delta=[-v for v in r['d']];return [r['hit']['position'],math.asin(delta[1]),math.atan2(delta[0],-delta[2]),2/(1.17 if portrait else 1)]
# Compare all before/after noninteraction data exactly (PNG, raw target, reflection, emission, state, geometry/draw counts).
async def run():
 assert os.environ.get('ROOT_EXCLUSIVE_CHROMIUM')=='YES'
 D=P/'native-pointer';D.mkdir(exist_ok=True)
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=str(P.parent/'recovered-browser-143/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  for portrait,wh in [(False,(640,360)),(True,(360,640))]:
   tag='P' if portrait else 'L';d=D/tag;d.mkdir(exist_ok=True)
   old,page,errors,net,cold=await startup(browser,base,wh,portrait);origSrc=await page.evaluate(src);baseline=await capture(page,str(d/'old-hero'),pre['hero']);baselineClose=await capture(page,str(d/'old-casing0'),camera(cpu['rays'][0],portrait));await click(page,*await center(page),portrait);oldHit=await page.evaluate('__cityQA.zoneInspect()');assert oldHit and oldHit.get('housing') and oldHit['zoneSign']==cpu['rays'][0]['hit']['zoneSign'];await click(page,*await center(page),portrait);oldReturn=await capture(page,str(d/'old-casing-return'),seek=None);assert oldReturn==baselineClose
   oldrec={'source':origSrc,'hero':baseline,'close':baselineClose,'error':errors,'network':net,'cold':cold,'oldHit':oldHit,'oldReturnExact':True};assert not net and not errors
   (d/'old.json').write_text(json.dumps(oldrec,indent=2));await old.close()
   ctx,page,errors,net,cold=await startup(browser,candidate,wh,portrait);assert await page.evaluate(src)==origSrc
   await page.evaluate('__cityQA.setFacadePeel(false)')
   fixed=await capture(page,str(d/'new-hero'),pre['hero']);assert fixed==baseline,(tag,'hero parity')
   fixedclose=await capture(page,str(d/'new-casing0'),camera(cpu['rays'][0],portrait));assert fixedclose==baselineClose,(tag,'close parity')
   await page.evaluate('__cityQA.setFacadePeel(true)')
   # Direct CPU ray picks on all frozen actual source triangles, same IDs and distance; same visibility guards.
   direct=await page.evaluate('''r=>{let q=__cityQA;return r.map(({o,d})=>{let h=q.housingPick(o,d);q.setNeon(false);let a=q.housingPick(o,d);q.setNeon(true);q.setZone(false);let b=q.housingPick(o,d);q.setZone(true);q.setHousing(false);let c=q.housingPick(o,d);q.setHousing(true);return {h,a,b,c}})}''',cpu['rays'])
   for r,got in zip(cpu['rays'],direct):
    assert got['h']['zoneSign']==r['hit']['zoneSign'] and got['h']['triangle']==r['hit']['triangle'] and abs(got['h']['distance']-r['hit']['distance'])<1e-6 and got['a'] is None and got['b'] is None and got['c'] is None
   # Physical input. Fixed ordered 12 source rays. Stop on first genuine casing hit; record all attempted nearest actual receiver.
   trials=[];selected=None
   for j,r in enumerate(cpu['rays']):
    cam=camera(r,portrait);before=await capture(page,str(d/f'pick{j}-before'),cam);xy=await center(page);await click(page,*xy,portrait);hit=await page.evaluate('__cityQA.zoneInspect()');trials.append({'j':j,'hit':hit})
    if not hit:continue
    if hit.get('housing') and hit['zoneSign']==r['hit']['zoneSign']:
     selected=(j,r,before,xy);break
    await click(page,*xy,portrait)
   assert selected is not None,(tag,'no casing hit',trials)
   j,r,before,xy=selected
   close=await capture(page,str(d/'selected-close'));assert close['hit']['housing'] and close['state']['inspect']
   await drag(page,*xy,portrait);orbit=await capture(page,str(d/'selected-orbit'));assert orbit['state']['inspect'] and abs(orbit['state']['yaw']-close['state']['yaw'])>.2 and orbit['pngSHA']!=close['pngSHA']
   await click(page,*xy,portrait);ret=await capture(page,str(d/'selected-return'),seek=None);assert ret==before,(tag,'return mismatch',ret['state'],before['state'])
   # Genuine geometry selection with housing disabled; no exception or casing hit. This enters unchanged other source picking branches.
   await page.evaluate('__cityQA.setHousing(false)');await capture(page,str(d/'housing-off'),camera(r,portrait));await click(page,*xy,portrait);off=await page.evaluate('__cityQA.zoneInspect()');assert not off or not off.get('housing')
   if off:await click(page,*xy,portrait)
   await page.evaluate('__cityQA.setHousing(true)');restore=await capture(page,str(d/'housing-on-return'),camera(r,portrait));assert restore==before
   assert not errors and not net
   rec={'backend':browser.version,'orientation':tag,'cold':cold,'source':origSrc,'heroExact':True,'closeExact':True,'oldError':oldrec['error'],'oldPointerHit':oldrec['oldHit'],'oldPointerReturnExact':oldrec['oldReturnExact'],'candidateArtONDuringPointer':True,'physicalInput':'touchscreen+CDP touch' if portrait else 'mouse','direct':direct,'trials':trials,'selected':j,'before':before,'close':close,'orbit':orbit,'return':ret,'offHit':off,'restoreExact':True,'errors':errors,'network':net}
   (d/'pass.json').write_text(json.dumps(rec,indent=2));print(tag,'PASS',j,close['hit'],flush=True);await ctx.close()
  await browser.close()
asyncio.run(run())
