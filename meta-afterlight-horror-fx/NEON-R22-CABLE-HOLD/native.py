import asyncio,base64,json,time,hashlib,io
from pathlib import Path
from playwright.async_api import async_playwright
import numpy as np
from PIL import Image
P=Path.cwd();D=P/'native-R22';D.mkdir(exist_ok=True)
sha=lambda s:hashlib.sha256(s).hexdigest()
frozen=json.load(open('prereg.json'));assert sha((P/'NeonCityR22.html').read_bytes())==frozen['frozenCandidate']['candidate']
cams=json.load(open('cameras-private.json'))+json.load(open('cameras-wire-macro-private.json'));assert len(cams)==17
srcJS='''async()=>{const values=[...window.__sourceRawRegions,window.__climberRaw,window.__wetMaskRaw,window.__facadeRaw,window.__forestRaw,window.__rubbleRaw,window.__rubbleMaps,window.__panelRaw,window.__neonGIRaw];let out=[];for(const b of values){const u=b instanceof Uint8Array?b:new Uint8Array(b);out.push([u.byteLength,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u))).map(x=>x.toString(16).padStart(2,'0')).join('')]);}return out;}'''
capJS='''async({cam,t,on,debug,mirror,zone})=>{const q=__cityQA,c=document.getElementById('world');q.pause(true);q.setCamera(...cam);q.seek(t);q.setZoneDebug(zone);if(q.setWire){q.setWire(on);q.setWireDebug(debug);q.setWireReflection(mirror)}const old=__cityFrames;q.step();let start=performance.now();while(__cityFrames===old){if(performance.now()-start>60000)throw Error('step did not render');await new Promise(r=>requestAnimationFrame(r))}const d=q.wetRead(false),m=q.wetRead(true),g=c.getContext('webgl2');return {direct:d,mirror:m,png:c.toDataURL('image/png').split(',')[1],err:g.getError(),state:__cityState,draws:[window.__zoneDraw,window.__vegetationDraw,window.__forestDraw,window.__panelDraw,window.__rubbleDraw,window.__climberDraw,window.__housingDraw],wire:window.__r22WireDraw||null};}'''
def arr(d):return np.frombuffer(base64.b64decode(d['pixels']),np.uint8).reshape(d['h'],d['w'],4)
def marker(a,rgb):return np.all(a[:,:,:3]==rgb,axis=2)
def oldmarker(a):return (a[:,:,0]==17)&(a[:,:,2]==241)&(a[:,:,1]>=20)&(a[:,:,1]<110)
def pixels(a,b):return int(np.count_nonzero(np.max(np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')),axis=2)>=3))
def eqcap(a,b):return a['png']==b['png'] and a['direct']==b['direct'] and a['mirror']==b['mirror'] and a['draws']==b['draws'] and a['state']==b['state']
async def start(browser,path,wh):
 ctx=await browser.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1)
 page=await ctx.new_page();errors=[];net=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 t=time.monotonic();await page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000);await page.wait_for_function('window.__cityFrames>0||window.__cityFailure',timeout=240000)
 failure=await page.evaluate('window.__cityFailure||null')
 if failure:raise RuntimeError(f'{path.name}: {failure}')
 await page.evaluate('''()=>{const q=__cityQA;q.pause(true);q.setHousing(true);q.setHousingReflection(true);q.setHousingDebug(0);q.setRegions(true);q.setGpuSparks(true);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(true);q.setZoneReflect(true);q.setEffects(true,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI(true);q.setZoneDebug(0)}''')
 return ctx,page,errors,net,time.monotonic()-t
async def cap(page,c,t=4,on=True,debug=0,mirror=True,zone=0):
 s=await page.evaluate(capJS,dict(cam=c,t=t,on=on,debug=debug,mirror=mirror,zone=zone));assert s['err']==0;return s
def cmpold(a,b):return bool(np.array_equal(oldmarker(a),oldmarker(b)) and np.array_equal(a[oldmarker(a)],b[oldmarker(b)]))
def report(a,b,m):
 mask=marker(m,[251,3,247]);diff=np.any(a!=b,axis=2)
 return {'delta3':pixels(a,b),'any':int(diff.sum()),'marker':int(mask.sum()),'outsideAny':int((diff&~mask).sum())}
async def main():
 receipts=[];neg=[]
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=str(P.parent/'recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  for orient,wh in [('L',(640,360)),('P',(360,640))]:
   old,po,eo,no,to=await start(browser,P/'NeonCityR21.html',wh)
   # Freeze original source captures then close parent process context to minimize memory.
   source=await po.evaluate(srcJS);oldmeta=await po.evaluate('''()=>({zone:__cityQA.zoneStats,tri:__cityQA.zoneTriangles,housing:__cityQA.housingInfo()})''');base={}
   for c in cams:
    a=await cap(po,c['camera']);m=await cap(po,c['camera'],zone=2);base[c['name']]=(a,m)
   assert not eo and not no;await old.close()
   ctx,page,errs,net,cold=await start(browser,P/'NeonCityR22.html',wh)
   src=await page.evaluate(srcJS);assert src==source
   meta=await page.evaluate('''()=>({zone:__cityQA.zoneStats,tri:__cityQA.zoneTriangles,housing:__cityQA.housingInfo()})''');assert meta==oldmeta
   winfo=await page.evaluate('''()=>__cityQA.wireInfo()''');assert winfo['triangles']==15696 and winfo['vertices']==8066 and len(winfo['stats'])==109
   for c in cams:
    a,m=base[c['name']];cam=c['camera'];name=c['name'];off=await cap(page,cam,on=False);on=await cap(page,cam);debug=await cap(page,cam,debug=1);lit=await cap(page,cam,zone=2);noMirror=await cap(page,cam,mirror=False);off2=await cap(page,cam,on=False);on2=await cap(page,cam)
    da,db,dm=arr(off['direct']),arr(on['direct']),arr(debug['direct']);ra,rb,rm=arr(off['mirror']),arr(on['mirror']),arr(debug['mirror'])
    r={'orientation':orient,'view':name,'kind':c['kind'],'oldOFFexact':eqcap(a,off),'OFFreturnExact':eqcap(off,off2),'ONreturnExact':eqcap(on,on2),'oldDrawExact':on['draws']==a['draws'],'oldEmitterDirectExact':cmpold(arr(m['direct']),arr(lit['direct'])),'oldEmitterMirrorExact':cmpold(arr(m['mirror']),arr(lit['mirror'])),'sameSourceMirrorWhenWireMirrorOff':noMirror['mirror']==off['mirror'],'direct':report(da,db,dm),'mirror':report(ra,rb,rm),'drawWire':on['wire']}
    if c['kind']=='wireMacro':
     later=await cap(page,cam,t=5.4,debug=1);returnMarker=await cap(page,cam,debug=1)
     r['motionMarkerChanged']=int(np.count_nonzero(marker(dm,[251,3,247])!=marker(arr(later['direct']),[251,3,247])));r['markerReturnExact']=debug['direct']==returnMarker['direct'] and debug['mirror']==returnMarker['mirror']
    for k,s in [('before',off),('after',on),('marker',debug)]:
     if c['kind'] in ['hero','wireMacro'] or name.startswith('close'):
      (D/f'{orient}-{name}-{k}.png').write_bytes(base64.b64decode(s['png']))
    receipts.append(r);(D/'receipt-partial.json').write_text(json.dumps(receipts,indent=2));print(orient,name,r,flush=True)
   print('orient timing',orient,to,cold,'source hashes',source,'errors',errs,net,flush=True)
   assert not errs and not net;await ctx.close()
  for name,needle in [('raw','sourcepack integrity'),('gi','neon GI cache integrity')]:
   ctx=await browser.new_context(viewport={'width':640,'height':360});p=await ctx.new_page();await p.goto((P/f'negative-{name}.html').as_uri(),wait_until='domcontentloaded',timeout=120000);await p.wait_for_function('window.__cityFailure',timeout=120000);v=await p.evaluate('''()=>({error:document.querySelector('#error').innerText,style:getComputedStyle(document.querySelector('#error')).display,frames:window.__cityFrames||0,ready:!!window.__metaBootReady})''');v.update(name=name,pass_=needle in v['error'] and v['style']!='none' and not v['frames'] and not v['ready']);neg.append(v);print(v,flush=True);await ctx.close()
  ctx=await browser.new_context(java_script_enabled=False,viewport={'width':360,'height':640});p=await ctx.new_page();await p.goto((P/'NeonCityR22.html').as_uri(),wait_until='domcontentloaded');visible=await p.locator('#boot').is_visible();neg.append({'name':'disabledJS','pass_':visible});await ctx.close();await browser.close()
 (D/'native-receipt.json').write_text(json.dumps({'candidate':frozen['frozenCandidate']['candidate'],'views':receipts,'negatives':neg},indent=2))
asyncio.run(main())
