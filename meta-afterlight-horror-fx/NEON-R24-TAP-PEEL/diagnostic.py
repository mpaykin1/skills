import asyncio,base64,json,time,hashlib,io
from pathlib import Path
from playwright.async_api import async_playwright
import numpy as np
P=Path.cwd();D=P/'native-diagnostic';D.mkdir(exist_ok=True)
sha=lambda s:hashlib.sha256(s).hexdigest()
old=P.parent/'neon-city-r22-recovery'/'NeonCityR21.html'
tap=P.parent/'neon-city-r21-tap-compat'/'NeonCityR21Tap.html'
candidate=P.parent/'neon-city-r23-peel'/'NeonCityR23.html'
frozen=json.load(open(P.parent/'neon-city-r23-peel'/'prereg.json'))
linked=json.load(open(P.parent/'neon-city-r23-peel'/'native-R23/143/native-receipt.json'))
assert sha(candidate.read_bytes())==frozen['frozenCandidate']['candidate']
assert sha(old.read_bytes())==frozen['frozenCandidate']['parentR21']
assert sha(Path('cameras-private.json').read_bytes())==frozen['cameraSHA']
taprec=json.load(open(P.parent/'neon-city-r21-tap-compat'/'build-receipt.json'));assert sha(tap.read_bytes())==taprec['candidate'] and taprec['parent']==frozen['frozenCandidate']['parentR21'] and taprec['inverseExact'];tapsummary=P.parent/'neon-city-r21-tap-compat'/'native-summary.json';tq=json.loads(tapsummary.read_text());assert len(tq['nativeRecords'])==2 and all(x['heroExact'] and x['closeExact'] and x['sourceHashesExact'] and x['returnExact'] and x['reONExact'] for x in tq['nativeRecords'])
cams=json.load(open('cameras-private.json'))
targets=[{'orientation':r['orientation'],'view':r['view'],'direct':r['directOnly']['outsideAny'],'mirror':r['mirror']['outsideAny']} for r in linked['views'] if r['directOnly']['outsideAny'] or r['mirror']['outsideAny']]
assert sum(r['direct'] for r in targets)==41 and sum(r['mirror'] for r in targets)==2
assert all(r['oldOFFexact'] and r['OFFreturnExact'] and r['ONreturnExact'] for r in linked['views'])
capJS='''async({cam,t,on,debug,mirror,zone,sparks,contact,oldFacade})=>{
 const q=__cityQA,c=document.getElementById('world');q.pause(true);q.setCamera(...cam);q.seek(t);q.setZoneDebug(zone);q.setEffects(mirror,true,true);q.setGpuSparks(sparks);q.setSparkReflection(sparks);q.setRubbleContact(contact);q.setFacadeDebug(oldFacade);if(q.setFacadePeel){q.setFacadePeel(on);q.setFacadePeelDebug(debug)}
 const old=__cityFrames;q.step();let start=performance.now();while(__cityFrames===old){if(performance.now()-start>60000)throw Error('step did not render');await new Promise(r=>requestAnimationFrame(r))}
 window.__diagFbos=[];window.__diagCapture=true;let d,m;try{d=q.wetRead(false);m=q.wetRead(true)}finally{window.__diagCapture=false}
 const g=c.getContext('webgl2');return {direct:d,mirror:m,err:g.getError(),draws:[window.__zoneDraw,window.__vegetationDraw,window.__forestDraw,window.__panelDraw,window.__rubbleDraw,window.__climberDraw,window.__housingDraw]};
}'''
def arr(d):return np.frombuffer(base64.b64decode(d['pixels']),np.uint8).reshape(d['h'],d['w'],4)
def marker(a):return np.all(a[:,:,:3]==[251,3,247],axis=2)
def coords(a,b,m):return np.argwhere(np.any(a!=b,axis=2)&~marker(m))
def alpha_interval(base,blend,obs):
 # shader outputs constant contact RGB .019/.021/.026 in UNORM blend, source over exact current byte destination.
 lo,hi=0.,1.
 for a,k,b in zip(base[:3],blend,obs[:3]):
  c=k-a
  if abs(c)<1e-10:
   if abs(b-a)>.5:return None
  else:
   r0=(b-.5-a)/c;r1=(b+.5-a)/c;lo=max(lo,min(r0,r1));hi=min(hi,max(r0,r1))
 return [float(lo),float(hi)] if lo<=hi else None
async def start(browser,path,wh):
 ctx=await browser.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1)
 page=await ctx.new_page();await page.add_init_script(path=str(P/'depth-probe.js'));await page.add_init_script(path=str(P/'source-ray.js'))
 errors=[];net=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 await page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000);await page.wait_for_function('window.__cityFrames>0||window.__cityFailure',timeout=240000)
 failure=await page.evaluate('window.__cityFailure||null')
 if failure:raise RuntimeError(f'{path.name}: {failure}')
 await page.evaluate('''()=>{const q=__cityQA;q.pause(true);q.setHousing(true);q.setHousingReflection(true);q.setHousingDebug(0);q.setRegions(true);q.setGpuSparks(true);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(true);q.setZoneReflect(true);q.setEffects(true,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI(true);q.setZoneDebug(0)}''')
 return ctx,page,errors,net
async def cap(page,c,mirror=True,on=True,debug=False,sparks=True,contact=True,oldFacade=False,zone=0):
 s=await page.evaluate(capJS,dict(cam=c,t=4,on=on,debug=debug,mirror=mirror,zone=zone,sparks=sparks,contact=contact,oldFacade=oldFacade));assert s['err']==0;return s
async def main():
 out={'candidateSHA':sha(candidate.read_bytes()),'oldSHA':sha(old.read_bytes()),'tapCompatSHA':sha(tap.read_bytes()),'tapCompatIndependentNativeSHA':sha(tapsummary.read_bytes()),'frozenReceiptSHA':sha((P.parent/'neon-city-r23-peel'/'native-R23/143/native-receipt.json').read_bytes()),'scope':'post-frozen diagnostic only, no masks changed; real source depth and original mesh ray, independent blend toggles. All old strict HOLD remains.','targets':targets,'rows':[]}
 def save(): (D/'receipt-partial.json').write_text(json.dumps(out,indent=2))
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=str(P.parent/'recovered-browser-143/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  for orient,wh in [('L',(640,360)),('P',(360,640))]:
   # Reacquire unchanged source R21 first on this same historical backend and exact original affected views.
   oldctx,oldpage,olderrs,oldnet=await start(browser,old,wh);baseline={}
   for target in [r for r in targets if r['orientation']==orient]:
    c=next(x['camera'] for x in cams if x['name']==target['view'])
    for typ in ['direct','mirror']:
     if not target[typ]:continue
     q=await cap(oldpage,c,mirror=typ=='mirror',on=False);baseline[(target['view'],typ)]=q[typ]
   assert not olderrs and not oldnet;await oldctx.close()
   ctx,page,errs,net=await start(browser,candidate,wh)
   for target in [r for r in targets if r['orientation']==orient]:
    c=next(x['camera'] for x in cams if x['name']==target['view'])
    for typ in ['direct','mirror']:
     if not target[typ]:continue
     refl=typ=='mirror'
     fOff=await cap(page,c,mirror=refl,on=False);fOn=await cap(page,c,mirror=refl)
     m=await cap(page,c,mirror=refl,debug=True,sparks=False)
     a,b,ma=arr(fOff[typ]),arr(fOn[typ]),arr(m[typ]);points=coords(a,b,ma)
     # persist immutable observed outside coordinates even if later probe fails
     xy=[[int(x),int(y)] for y,x in points]
     row={'orientation':orient,'view':target['view'],'pass':typ,'frozenOutside':target[typ],'actualOutside':len(points),'sameCount':len(points)==target[typ],'originalSameBackendOFFExact':fOff[typ]==baseline[(target['view'],typ)],'points':xy,'details':[]}
     out['rows'].append(row);save()
     # exact original direct/mirror depth from unchanged last marker frame
     dep=await page.evaluate('''({i,xy})=>window.__diagReadDepth(i,xy)''',dict(i=int(refl),xy=xy))
     assert len(dep)==len(points) and all(x['alpha']==255 for x in dep)
     # verify instrumentation restores rendering: same unchanged marker repeat must be exact.
     mrep=await cap(page,c,mirror=refl,debug=True,sparks=False)
     row['depthProbeRestoreExact']=mrep[typ]==m[typ]
     # independently toggle one original effect at a time; these are diagnostic, not replacement masks.
     nsOff=await cap(page,c,mirror=refl,on=False,sparks=False);nsOn=await cap(page,c,mirror=refl,sparks=False)
     ncOff=await cap(page,c,mirror=refl,on=False,sparks=False,contact=False);ncOn=await cap(page,c,mirror=refl,sparks=False,contact=False)
     ncMask=await cap(page,c,mirror=refl,debug=True,sparks=False,contact=False)
     oldMask=await cap(page,c,mirror=refl,sparks=False,contact=False,oldFacade=True)
     ac,bc,mc,om=arr(ncOff[typ]),arr(ncOn[typ]),arr(ncMask[typ]),arr(oldMask[typ]);sa,sb=arr(nsOff[typ]),arr(nsOn[typ])
     for j,(y,x) in enumerate(points):
      vals={k:v[y,x].tolist()for k,v in [('off',a),('on',b),('marker',ma),('noSparksOff',sa),('noSparksOn',sb),('noContactOff',ac),('noContactOn',bc),('noContactMarker',mc),('oldFacadeMarker',om)]}
      ints={k:alpha_interval(vals[u],[.019*255,.021*255,.026*255],vals[v])for k,u,v in [('marker','noContactMarker','marker'),('off','noContactOff','noSparksOff'),('on','noContactOn','noSparksOn')]}
      hit=await page.evaluate('''x=>window.__diagSourceRay(x)''',dict(cam=c,directWH=[m['direct']['w'],m['direct']['h']],rawWH=[m[typ]['w'],m[typ]['h']],p=xy[j],mirror=refl,depth24=dep[j]['depth24']))
      row['details'].append({'xy':xy[j],'values':vals,'depth24':dep[j]['depth24'],'sourceRay':hit,'noSparkPairChanged':bool(np.any(sa[y,x]!=sb[y,x])),'noContactPairChanged':bool(np.any(ac[y,x]!=bc[y,x])),'noContactMarkerExact':bool(marker(mc)[y,x]),'oldFacadeMarkerExact':bool(marker(om)[y,x]),'contactBlendIntervals':ints})
     save();print(orient,target['view'],typ,len(points),row['depthProbeRestoreExact'],[(d['xy'],d['noSparkPairChanged'],d['noContactMarkerExact'],d['contactBlendIntervals']['marker'])for d in row['details']],flush=True)
   assert not errs and not net,(errs,net);await ctx.close()
  await browser.close()
 (D/'receipt.json').write_text(json.dumps(out,indent=2))
asyncio.run(main())
