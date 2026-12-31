import asyncio,base64,json,time,hashlib
from pathlib import Path
from playwright.async_api import async_playwright
import numpy as np
P=Path.cwd();D=P/'native-linked';D.mkdir(exist_ok=True)
sha=lambda s:hashlib.sha256(s).hexdigest()
old=P.parent/'neon-city-r22-recovery'/'NeonCityR21.html'
candidate=P.parent/'neon-city-r23-peel'/'NeonCityR23.html'
frozen=json.load(open(P.parent/'neon-city-r23-peel'/'prereg.json'))
prev=json.load(open('native-diagnostic/receipt.json'))
assert sha(candidate.read_bytes())==prev['candidateSHA']==frozen['frozenCandidate']['candidate'] and sha(old.read_bytes())==prev['oldSHA']==frozen['frozenCandidate']['parentR21']
assert sha(Path('cameras-private.json').read_bytes())==frozen['cameraSHA']
assert len(prev['rows'])==11 and sum(len(q['details'])for q in prev['rows'])==43
cams=json.load(open('cameras-private.json'))
capJS='''async({cam,mirror,on,debug,skip,oldFacade,fallback})=>{
 const q=__cityQA,c=document.getElementById('world');q.pause(true);q.setCamera(...cam);q.seek(4);q.setZoneDebug(0);q.setEffects(mirror,true,true);q.setGpuSparks(!fallback);q.setSparkReflection(!fallback);q.setSparkLegacy(false);q.setRubbleContact(true);q.setFacadeDebug(oldFacade);if(q.setFacadePeel){q.setFacadePeel(on);q.setFacadePeelDebug(debug)}
 window.__diagSkipRealParticles=skip;window.__diagResetParticleAudit();
 const old=__cityFrames;q.step();let start=performance.now();while(__cityFrames===old){if(performance.now()-start>60000)throw Error('step did not render');await new Promise(r=>requestAnimationFrame(r))}
 window.__diagFbos=[];window.__diagCapture=true;let d,m;try{d=q.wetRead(false);m=q.wetRead(true)}finally{window.__diagCapture=false}
 const g=c.getContext('webgl2');return {direct:d,mirror:m,err:g.getError(),audit:window.__diagParticleAudit};
}'''
def arr(d):return np.frombuffer(base64.b64decode(d['pixels']),np.uint8).reshape(d['h'],d['w'],4)
def marker(a):return np.all(a[:,:,:3]==[251,3,247],axis=2)
def outside(a,b,m):return np.argwhere(np.any(a!=b,axis=2)&~marker(m))
async def start(browser,path,wh):
 ctx=await browser.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1)
 page=await ctx.new_page()
 for f in ['depth-probe.js','source-ray.js','skip-real-draw.js']:await page.add_init_script(path=str(P/f))
 errors=[];net=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 await page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000);await page.wait_for_function('window.__cityFrames>0||window.__cityFailure',timeout=240000)
 failure=await page.evaluate('window.__cityFailure||null')
 if failure:raise RuntimeError(f'{path.name}: {failure}')
 await page.evaluate('''()=>{const q=__cityQA;q.pause(true);q.setHousing(true);q.setHousingReflection(true);q.setHousingDebug(0);q.setRegions(true);q.setGpuSparks(true);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(true);q.setZoneReflect(true);q.setEffects(true,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI(true);q.setZoneDebug(0)}''')
 return ctx,page,errors,net
async def cap(page,c,mirror=True,on=True,debug=False,skip=False,oldFacade=False,fallback=False):
 s=await page.evaluate(capJS,dict(cam=c,mirror=mirror,on=on,debug=debug,skip=skip,oldFacade=oldFacade,fallback=fallback));assert s['err']==0
 a=s['audit'];expected=0 if fallback else (2 if mirror else 1)
 assert len(a['calls'])==expected,(a,expected)
 assert a['uniforms'] and all(x==(0 if fallback else 1)for x in a['uniforms']),a
 for x in a['calls']:assert x['skip']==skip and x['mode']==4 and x['first']==0 and x['count']==6 and x['instances']>0 and x['blend'] and not x['depthWrite'] and x['src']==770 and x['dst']==1,x
 return s
async def main():
 out={'status':'SEPARATE linked diagnostic; original frozen HOLD unchanged; no promotion','candidateSHA':sha(candidate.read_bytes()),'oldSHA':sha(old.read_bytes()),'prior43RawProofSHA':sha(Path('native-diagnostic/receipt.json').read_bytes()),'rows':[]}
 def save(): (D/'receipt-partial.json').write_text(json.dumps(out,indent=2))
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=str(P.parent/'recovered-browser-143/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  for orient,wh in [('L',(640,360)),('P',(360,640))]:
   # Old R21 first: unchanged full frame, skip-only old frame, broad source receiver marker skip-only.
   ox,op,oe,on=await start(browser,old,wh);base={}
   for row in [q for q in prev['rows']if q['orientation']==orient]:
    c=next(x['camera']for x in cams if x['name']==row['view']);typ=row['pass'];ref=typ=='mirror'
    f=await cap(op,c,mirror=ref);sk=await cap(op,c,mirror=ref,skip=True);m=await cap(op,c,mirror=ref,skip=True,oldFacade=True)
    base[(row['view'],typ)]=(f[typ],sk[typ],m[typ],m['audit'])
   assert not oe and not on;await ox.close()
   cx,cp,ce,cn=await start(browser,candidate,wh)
   for row in [q for q in prev['rows']if q['orientation']==orient]:
    c=next(x['camera']for x in cams if x['name']==row['view']);typ=row['pass'];ref=typ=='mirror';key=(row['view'],typ);f0,sk0,om,oa=base[key]
    fOff=await cap(cp,c,mirror=ref,on=False);fOn=await cap(cp,c,mirror=ref)
    sOff=await cap(cp,c,mirror=ref,on=False,skip=True);sOn=await cap(cp,c,mirror=ref,skip=True)
    m=await cap(cp,c,mirror=ref,debug=True,skip=True)
    # actual existing framebuffer depth at new, unoccluded corrected diagnostic marker, unchanged candidate
    xy=row['points'];dep=await cp.evaluate('''({i,xy})=>window.__diagReadDepth(i,xy)''',dict(i=int(ref),xy=xy))
    mr=await cap(cp,c,mirror=ref,debug=True,skip=True)
    fb=await cap(cp,c,mirror=ref,debug=True,fallback=True)
    a,b=arr(fOff[typ]),arr(fOn[typ]);sa,sb=arr(sOff[typ]),arr(sOn[typ]);cm=arr(m[typ]);oldm=arr(om);fm=arr(fb[typ])
    fullOutside=outside(a,b,cm);skipOutside=outside(sa,sb,cm)
    rr={'orientation':orient,'view':row['view'],'pass':typ,'oldOriginalFullOFFExact':f0==fOff[typ],'oldOriginalSkipOFFExact':sk0==sOff[typ],'correctedDepthProbeRestoreExact':mr[typ]==m[typ],'priorOutside':len(xy),'newSeparateFullOutsideAny':len(fullOutside),'newSeparateSkipOutsideAny':len(skipOutside),'newSeparateFullOutsideCoordinates':[[int(x),int(y)]for y,x in fullOutside],'newSeparateSkipOutsideCoordinates':[[int(x),int(y)]for y,x in skipOutside],'actualOldBroadAudit':oa,'actualNewMarkerAudit':m['audit'],'actualFallbackAudit':fb['audit'],'details':[]}
    out['rows'].append(rr);save()
    for j,(x,y) in enumerate(xy):
     pre=row['details'][j];assert pre['xy']==[x,y]
     hit=await cp.evaluate('''x=>window.__diagSourceRay(x)''',dict(cam=c,directWH=[m['direct']['w'],m['direct']['h']],rawWH=[m[typ]['w'],m[typ]['h']],p=[x,y],mirror=ref,depth24=dep[j]['depth24']))
     vals={k:v[y,x].tolist()for k,v in [('fullOff',a),('fullOn',b),('skipOff',sa),('skipOn',sb),('correctedMarker',cm),('oldBroadMarker',oldm),('legacyFallbackMarker',fm)]}
     rr['details'].append({'xy':[x,y],'values':vals,'priorRawPairExact':vals['fullOff']==pre['values']['off'] and vals['fullOn']==pre['values']['on'],'priorFallbackMarkerExact':vals['legacyFallbackMarker']==pre['values']['marker'],'correctedReceiverMarkerExact':bool(marker(cm)[y,x]),'oldBroadReceiverMarkerExact':bool(marker(oldm)[y,x]),'skipPairChanged':bool(np.any(sa[y,x]!=sb[y,x])),'oldFallbackDepth24':pre['depth24'],'correctedDepth24':dep[j]['depth24'],'oldFallbackSourceRayGap':pre['sourceRay']['gap'],'correctedSourceRay':hit})
    save();print(orient,row['view'],typ,rr['priorOutside'],'newOutside',rr['newSeparateFullOutsideAny'],rr['newSeparateSkipOutsideAny'],'receivers',sum(d['correctedReceiverMarkerExact']for d in rr['details']),sum(d['oldBroadReceiverMarkerExact']for d in rr['details']),flush=True)
   assert not ce and not cn,(ce,cn);await cx.close()
  await browser.close()
 (D/'receipt.json').write_text(json.dumps(out,indent=2))
asyncio.run(main())
