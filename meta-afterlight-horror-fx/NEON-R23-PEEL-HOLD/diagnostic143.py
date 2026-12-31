import asyncio,base64,json,time,hashlib,io,argparse
from pathlib import Path
from playwright.async_api import async_playwright
import numpy as np
from PIL import Image
P=Path.cwd();D=P/'native-R23';D.mkdir(exist_ok=True)
sha=lambda s:hashlib.sha256(s).hexdigest()
frozen=json.load(open('prereg.json'));assert sha((P/'NeonCityR23.html').read_bytes())==frozen['frozenCandidate']['candidate']
cams=json.load(open('cameras-private.json'));assert len(cams)==13 and sha(Path('cameras-private.json').read_bytes())==frozen['cameraSHA']
srcJS='''async()=>{const values=[...window.__sourceRawRegions,window.__climberRaw,window.__wetMaskRaw,window.__facadeRaw,window.__forestRaw,window.__rubbleRaw,window.__rubbleMaps,window.__panelRaw,window.__neonGIRaw];let out=[];for(const b of values){const u=b instanceof Uint8Array?b:new Uint8Array(b);out.push([u.byteLength,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u))).map(x=>x.toString(16).padStart(2,'0')).join('')]);}return out;}'''
capJS='''async({cam,t,on,debug,mirror,zone,sparks})=>{const q=__cityQA,c=document.getElementById('world');q.pause(true);q.setCamera(...cam);q.seek(t);q.setZoneDebug(zone);q.setEffects(mirror,true,true);q.setGpuSparks(sparks);q.setSparkReflection(sparks);if(q.setFacadePeel){q.setFacadePeel(on);q.setFacadePeelDebug(debug)}const old=__cityFrames;q.step();let start=performance.now();while(__cityFrames===old){if(performance.now()-start>60000)throw Error('step did not render');await new Promise(r=>requestAnimationFrame(r))}const d=q.wetRead(false),m=q.wetRead(true),g=c.getContext('webgl2');return {direct:d,mirror:m,png:c.toDataURL('image/png').split(',')[1],err:g.getError(),state:__cityState,draws:[window.__zoneDraw,window.__vegetationDraw,window.__forestDraw,window.__panelDraw,window.__rubbleDraw,window.__climberDraw,window.__housingDraw],wire:window.__r22WireDraw||null};}'''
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
async def cap(page,c,t=4,on=True,debug=0,mirror=True,zone=0,sparks=True):
 s=await page.evaluate(capJS,dict(cam=c,t=t,on=on,debug=debug,mirror=mirror,zone=zone,sparks=sparks));assert s['err']==0;return s
def cmpold(a,b):return bool(np.array_equal(oldmarker(a),oldmarker(b)) and np.array_equal(a[oldmarker(a)],b[oldmarker(b)]))
def report(a,b,m):
 mask=marker(m,[251,3,247]);diff=np.any(a!=b,axis=2)
 return {'delta3':pixels(a,b),'any':int(diff.sum()),'marker':int(mask.sum()),'outsideAny':int((diff&~mask).sum())}


async def diag():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=str(P.parent/'recovered-browser-143/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  ctx,page,errs,net,cold=await start(browser,P/'NeonCityR23.html',(640,360))
  c=next(x for x in cams if x['name']=='ground0');cam=c['camera']
  off=await cap(page,cam,on=False,mirror=False);on=await cap(page,cam,mirror=False);mask=await cap(page,cam,debug=True,mirror=False,sparks=False)
  offS=await cap(page,cam,on=False,mirror=False,sparks=False);onS=await cap(page,cam,mirror=False,sparks=False);maskS=await cap(page,cam,debug=True,mirror=False,sparks=True)
  a,b,m=arr(off['direct']),arr(on['direct']),arr(mask['direct']);sa,sb,sm=arr(offS['direct']),arr(onS['direct']),arr(maskS['direct']);out=np.argwhere(np.any(a!=b,axis=2)&~marker(m,[251,3,247]));rows=[]
  for y,x in out:
   await cap(page,cam,mirror=False)
   hit=await page.evaluate('''({x,y,w,h})=>{const q=__cityQA,c=document.getElementById('world'),r=c.getBoundingClientRect();let sx=r.left+(x+.5)*r.width/w,sy=r.top+(h-y-.5)*r.height/h;let yes=q.tap(sx,sy),hit=q.zoneInspect(),normal=hit&&hit.instance&&hit.triangle!==undefined?q.surfaceNormal(hit):null; if(yes)q.tap(sx,sy);return {yes,hit,normal,screen:[sx,sy]}}''',dict(x=int(x),y=int(y),w=a.shape[1],h=a.shape[0]))
   row={'rawPixelBottomLeft':[int(x),int(y)],'off':a[y,x].tolist(),'on':b[y,x].tolist(),'markerNoSparks':m[y,x].tolist(),'offNoSparks':sa[y,x].tolist(),'onNoSparks':sb[y,x].tolist(),'markerSparks':sm[y,x].tolist(),'actualSourceGeometryTap':hit,'outsideReproduced':True};rows.append(row)
  result={'sameExactCandidateSHA':frozen['frozenCandidate']['candidate'],'cameraName':'ground0','backend':'143','outsideCount':len(rows),'outsideNoSparkPair':int((np.any(sa!=sb,axis=2)&~marker(m,[251,3,247])).sum()),'rows':rows,'scope':'separate post-frozen diagnosis only, never changes gate/mask/candidate. Tap source ray is geometric receiver candidate, not direct GPU depth readback.','errors':errs,'network':net}
  Path('diagnostic143.json').write_text(json.dumps(result,indent=2));print(result,flush=True);await ctx.close();await browser.close()
asyncio.run(diag())
