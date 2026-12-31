import asyncio,base64,json,time,hashlib,io,argparse
from pathlib import Path
from playwright.async_api import async_playwright
import numpy as np
from PIL import Image
P=Path.cwd();D=P/'native-R24';D.mkdir(exist_ok=True)
sha=lambda s:hashlib.sha256(s).hexdigest()
frozen=json.load(open('prereg.json'));assert sha((P/'NeonCityR24.html').read_bytes())==frozen['frozenCandidate']['candidate']
cams=json.load(open('cameras-private.json'));assert len(cams)==13 and sha(Path('cameras-private.json').read_bytes())==frozen['cameraSHA']
srcJS='''async()=>{const values=[...window.__sourceRawRegions,window.__climberRaw,window.__wetMaskRaw,window.__facadeRaw,window.__forestRaw,window.__rubbleRaw,window.__rubbleMaps,window.__panelRaw,window.__neonGIRaw];let out=[];for(const b of values){const u=b instanceof Uint8Array?b:new Uint8Array(b);out.push([u.byteLength,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u))).map(x=>x.toString(16).padStart(2,'0')).join('')]);}return out;}'''
capJS='''async({cam,t,on,debug,mirror,zone,skip})=>{const q=__cityQA,c=document.getElementById('world');q.pause(true);q.setCamera(...cam);q.seek(t);q.setZoneDebug(zone);q.setEffects(mirror,true,true);q.setGpuSparks(true);q.setSparkReflection(true);q.setSparkLegacy(false);window.__diagSkipRealParticles=skip;window.__diagResetParticleAudit();if(q.setFacadePeel){q.setFacadePeel(on);q.setFacadePeelDebug(debug)}const old=__cityFrames;q.step();let start=performance.now();while(__cityFrames===old){if(performance.now()-start>60000)throw Error('step did not render');await new Promise(r=>requestAnimationFrame(r))}const d=q.wetRead(false),m=q.wetRead(true),g=c.getContext('webgl2');return {direct:d,mirror:m,png:c.toDataURL('image/png').split(',')[1],err:g.getError(),state:__cityState,draws:[window.__zoneDraw,window.__vegetationDraw,window.__forestDraw,window.__panelDraw,window.__rubbleDraw,window.__climberDraw,window.__housingDraw],particleAudit:window.__diagParticleAudit};}'''
def arr(d):return np.frombuffer(base64.b64decode(d['pixels']),np.uint8).reshape(d['h'],d['w'],4)
def marker(a,rgb):return np.all(a[:,:,:3]==rgb,axis=2)
def oldmarker(a):return (a[:,:,0]==17)&(a[:,:,2]==241)&(a[:,:,1]>=20)&(a[:,:,1]<110)
def pixels(a,b):return int(np.count_nonzero(np.max(np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')),axis=2)>=3))
def eqcap(a,b):return a['png']==b['png'] and a['direct']==b['direct'] and a['mirror']==b['mirror'] and a['draws']==b['draws'] and a['state']==b['state']
async def start(browser,path,wh):
 ctx=await browser.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1)
 page=await ctx.new_page();await page.add_init_script(path=str(P/'skip-real-draw.js'));errors=[];net=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 t=time.monotonic();await page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000);await page.wait_for_function('window.__cityFrames>0||window.__cityFailure',timeout=240000)
 failure=await page.evaluate('window.__cityFailure||null')
 if failure:raise RuntimeError(f'{path.name}: {failure}')
 await page.evaluate('''()=>{const q=__cityQA;q.pause(true);q.setHousing(true);q.setHousingReflection(true);q.setHousingDebug(0);q.setRegions(true);q.setGpuSparks(true);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(true);q.setZoneReflect(true);q.setEffects(true,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI(true);q.setZoneDebug(0)}''')
 return ctx,page,errors,net,time.monotonic()-t
async def cap(page,c,t=4,on=True,debug=0,mirror=True,zone=0,skip=False):
 s=await page.evaluate(capJS,dict(cam=c,t=t,on=on,debug=debug,mirror=mirror,zone=zone,skip=skip));assert s['err']==0
 a=s['particleAudit'];assert len(a['calls'])==(2 if mirror else 1) and a['uniforms'] and all(x==1 for x in a['uniforms']),a
 for x in a['calls']:assert x['skip']==skip and x['mode']==4 and x['first']==0 and x['count']==6 and x['instances']>0 and x['blend'] and not x['depthWrite'] and x['src']==770 and x['dst']==1,x
 return s
def cmpold(a,b):return bool(np.array_equal(oldmarker(a),oldmarker(b)) and np.array_equal(a[oldmarker(a)],b[oldmarker(b)]))
def report(a,b,m):
 mask=marker(m,[251,3,247]);diff=np.any(a!=b,axis=2)
 return {'delta3':pixels(a,b),'any':int(diff.sum()),'marker':int(mask.sum()),'outsideAny':int((diff&~mask).sum())}

async def main():
 parser=argparse.ArgumentParser();parser.add_argument('--backend',choices=['143'],required=True);parser.add_argument('--baseline-only',action='store_true');opts=parser.parse_args()
 root=P.parent/('recovered-browser-143' if opts.backend=='143' else 'recovered-browser')
 D2=D/opts.backend;D2.mkdir(exist_ok=True)
 rows=[];history=[];neg=[];metaRows=[]
 oldPath=P.parent/'neon-city-r21-tap-compat'/'NeonCityR21Tap.html';assert sha(oldPath.read_bytes())==frozen['frozenCandidate']['parentR21TapCompat']
 def store():
  (D2/'native-partial.json').write_text(json.dumps({'backend':opts.backend,'candidate':frozen['frozenCandidate']['candidate'],'views':rows,'originalIndependentRepeats':history,'metadata':metaRows,'negatives':neg},indent=2))
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=str(root/'chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  for orient,wh in [('L',(640,360)),('P',(360,640))]:
   old,po,eo,no,to=await start(browser,oldPath,wh)
   source=await po.evaluate(srcJS);metaJS='''()=>({zone:__cityQA.zoneStats,tri:__cityQA.zoneTriangles,housing:__cityQA.housingInfo(),facade:__cityQA.facadeInfo(),instances:__cityQA.instances,source:__cityQA.sourceAssets,regions:__cityQA.regionStats()})'''
   oldmeta=await po.evaluate(metaJS);base={}
   for c in cams:
    a=await cap(po,c['camera']);m=await cap(po,c['camera'],zone=2);base[c['name']]=(a,m)
   assert not eo and not no;await old.close()
   repeat,pr,er,nr,tr=await start(browser,oldPath,wh);repeatSource=await pr.evaluate(srcJS);assert repeatSource==source and await pr.evaluate(metaJS)==oldmeta
   for c in cams:
    a,m=base[c['name']];rep=await cap(pr,c['camera']);rp=await cap(pr,c['camera'],zone=2)
    row={'orientation':orient,'view':c['name'],'fullExact':eqcap(a,rep),'emitterDirectExact':cmpold(arr(m['direct']),arr(rp['direct'])),'emitterMirrorExact':cmpold(arr(m['mirror']),arr(rp['mirror'])),'directDelta3':pixels(arr(a['direct']),arr(rep['direct'])),'mirrorDelta3':pixels(arr(a['mirror']),arr(rep['mirror']))}
    history.append(row);print('original-independent',opts.backend,row,flush=True);store()
   assert not er and not nr;await repeat.close()
   if opts.baseline_only:continue
   ctx,page,errs,net,cold=await start(browser,P/'NeonCityR24.html',wh)
   src=await page.evaluate(srcJS);meta=await page.evaluate(metaJS);assert src==source and meta==oldmeta
   raw=await page.evaluate('''async()=>({len:__facadePeelRaw.length,sha:[...new Uint8Array(await crypto.subtle.digest('SHA-256',__facadePeelRaw))].map(x=>x.toString(16).padStart(2,'0')).join('')})''');assert raw=={'len':21760,'sha':'de928963cb14eb880136bdfae8f6952328905ead8be85db868cd76e2e2d93bce'}
   metaRows.append({'orientation':orient,'sourceHashes':src,'sameOldMeta':True,'newAlpha':raw,'oldCold':to,'repeatCold':tr,'candidateCold':cold});store()
   for c in cams:
    a,m=base[c['name']];cam=c['camera'];name=c['name']
    off=await cap(page,cam,on=False);on=await cap(page,cam);lit=await cap(page,cam,zone=2)
    noOff=await cap(page,cam,on=False,mirror=False);noOn=await cap(page,cam,mirror=False);md=await cap(page,cam,debug=True,mirror=False,skip=True);mm=await cap(page,cam,debug=True,skip=True)
    off2=await cap(page,cam,on=False);on2=await cap(page,cam)
    d=report(arr(noOff['direct']),arr(noOn['direct']),arr(md['direct']));r=report(arr(off['mirror']),arr(on['mirror']),arr(mm['mirror']))
    rr={'orientation':orient,'view':name,'kind':c['kind'],'oldOFFexact':eqcap(a,off),'OFFreturnExact':eqcap(off,off2),'ONreturnExact':eqcap(on,on2),'oldDrawExact':on['draws']==a['draws'],'oldEmitterDirectExact':cmpold(arr(m['direct']),arr(lit['direct'])),'oldEmitterMirrorExact':cmpold(arr(m['mirror']),arr(lit['mirror'])),'directOnly':d,'mirror':r,'fullDelta3':pixels(arr(off['direct']),arr(on['direct'])),'directMarkerDrawAudit':md['particleAudit'],'mirrorMarkerDrawAudit':mm['particleAudit']}
    if c['kind'] in ['hero','close']:
     for k,s in [('before',off),('after',on),('marker',md)]: (D2/f'{orient}-{name}-{k}.png').write_bytes(base64.b64decode(s['png']))
    rows.append(rr);store();print('candidate',opts.backend,rr,flush=True)
   assert not errs and not net;await ctx.close()
  if not opts.baseline_only:
   for name,needle in [('raw','sourcepack integrity'),('alpha','facade peel integrity'),('gi','neon GI cache integrity')]:
    ctx=await browser.new_context(viewport={'width':640,'height':360});p=await ctx.new_page();await p.goto((P/f'negative-{name}.html').as_uri(),wait_until='domcontentloaded',timeout=120000);await p.wait_for_function('window.__cityFailure',timeout=120000)
    v=await p.evaluate('''()=>({error:window.__cityFailure,frames:window.__cityFrames||0,visible:getComputedStyle(document.getElementById('error')).display!=='none'})''')
    neg.append({'name':name,'actual':v,'pass':needle in v['error'] and v['frames']==0 and v['visible']});await ctx.close();store()
   ctx=await browser.new_context(java_script_enabled=False,viewport={'width':360,'height':640});p=await ctx.new_page();await p.goto((P/'NeonCityR24.html').as_uri(),wait_until='domcontentloaded');visible=await p.locator('#boot').is_visible();neg.append({'name':'disabledJS','pass':visible});await ctx.close();store()
  await browser.close()
 (D2/'native-receipt.json').write_text((D2/'native-partial.json').read_text())
asyncio.run(main())
