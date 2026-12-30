from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,time,hashlib,base64,io,numpy as np
from PIL import Image
p=P.cwd();out=p/'native';out.mkdir(exist_ok=True);build=json.load(open('build-receipt.json'));R={'build':build,'status':'RUNNING','runs':[]};old=p.parent/'neon-city-r17-vct/r17-candidate/NeonCityR17.html';candidate=p/'NeonCityR19GI.html'
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(old.read_bytes())==build['priorSha'] and sha(candidate.read_bytes())==build['candidateSha']
cams=json.load(open('../neon-city-r17-vct/r17-candidate/cameras-private.json'))
def save(): (out/'receipt.json').write_text(json.dumps(R,indent=2))
def digest(p):
 return p.evaluate('async()=>Promise.all([...window.__sourceRawRegions,window.__climberRaw,window.__wetMaskRaw,window.__facadeRaw,window.__forestRaw,window.__rubbleRaw,window.__rubbleMaps,window.__panelRaw,window.__neonGIRaw].map(async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b))).map(x=>x.toString(16).padStart(2,"0")).join("")))')
def shot(p,cam,on=True,debug=False,reflection=True,zoneLight=True,phase=4.):
 f=p.evaluate('__cityFrames');p.evaluate('([cam,on,debug,reflection,zoneLight,phase])=>{let q=__cityQA;q.pause(true);q.setCamera(...cam);q.seek(phase);q.setRegions(true);q.setGpuSparks(!debug);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(zoneLight);q.setEffects(reflection,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI?.(true);q.setNeonGIDebug?.(0);q.setNeonGIDynamic?.(on);q.setNeonGIDynamicDebug?.(debug);q.step()}',[cam,on,debug,reflection,zoneLight,phase]);p.wait_for_function('f=>__cityFrames>f',arg=f,timeout=60000)
 a=p.evaluate('()=>{let g=document.querySelector("canvas").getContext("webgl2"),q=__cityQA;g.finish();return {png:document.querySelector("canvas").toDataURL(),main:q.wetRead(false),mirror:q.wetRead(true),gl:g.getError(),draw:[window.__zoneDraw,window.__vegetationDraw,window.__forestDraw,window.__panelDraw,window.__rubbleDraw,window.__climberDraw],stats:q.neonGIDynamicStats?.()||null,sceneTime:window.__cityState.time,zone:q.zoneStats.length||null,sourceTris:window.__cityState.triangles}}')
 assert a['gl']==0,a['gl'];return a
def equal(a,b,keys=['png','main','mirror','draw','zone','sourceTris']):return all(a[k]==b[k] for k in keys)
def raw(a,k):z=a[k];return np.frombuffer(base64.b64decode(z['pixels']),dtype='u1').reshape((z['h'],z['w'],4))
def marker(a,k):v=raw(a,k);return (v[:,:,:3]==[251,3,247]).all(2)
def diffmask(off,on,maskcase,k):
 a=raw(off,k);b=raw(on,k);d=np.max(np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')),2);mask=marker(maskcase,k)&~marker(off,k)
 return {'receiverPixels':int(mask.sum()),'changedAny':int((d>0).sum()),'changed3':int((d>=3).sum()),'outsideAny':int(((d>0)&~mask).sum()),'outside3':int(((d>=3)&~mask).sum()),'maxRGB':int(d.max()),'meanRGBChanged':float(d[d>0].mean()) if np.any(d) else 0.}
def hashes(a):
 return {k:sha(base64.b64decode(a[k]['pixels'])) for k in ['main','mirror']}|{'png':sha(base64.b64decode(a['png'].split(',')[1]))}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh,ids in [('landscape',(640,360),list(range(8))),('portrait',(360,640),list(range(8)))]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=mode=='portrait');q={'mode':mode,'errors':[],'http':[],'views':[]};R['runs'].append(q);save()
  def load(file):
   p=c.new_page();p.on('pageerror',lambda e:q['errors'].append(str(e)));p.on('console',lambda e:q['errors'].append(e.text)if e.type=='error'else None);p.on('request',lambda e:q['http'].append(e.url)if e.url.startswith(('http:','https:'))else None);t=time.monotonic();p.goto(file.resolve().as_uri(),wait_until='commit',timeout=120000);p.wait_for_function('()=>{if(window.__cityFailure)throw Error(window.__cityFailure);return window.__metaBootReady&&window.__cityQA&&window.__cityFrames>1}',timeout=180000);p.evaluate('__cityQA.pause(true)');return p,time.monotonic()-t
  try:
   views=[('hero',[[0,6,-4],.12,.03,45])]+[(f'd{d}',cams[d]['camera']) for d in ids];base,cs=load(old);hs=digest(base);q['coldBase']=cs;q['sourceRegionHashes']=hs;before={}
   for name,cam in views:
    x=shot(base,cam);before[name]=x;print(mode,'baseline',name,flush=True)
   base.close()
   tab,cc=load(candidate);q['coldCandidate']=cc;assert digest(tab)==hs,'source regions differ'
   q['atlasSHA']=tab.evaluate('async()=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",window.__neonGIDynamicRaw))).map(x=>x.toString(16).padStart(2,"0")).join("")');assert q['atlasSHA']==build['dynamicBasisSHA']
   for name,cam in views:
    src=before.pop(name);off=shot(tab,cam,False);on=shot(tab,cam,True);secondOff=shot(tab,cam,False);reon=shot(tab,cam,True)
    r={'view':name,'sourceOffExact':equal(src,off),'offReturnExact':equal(off,secondOff),'reOnExact':equal(on,reon),'drawCountsAndSourceTrisExact':equal(off,on,['draw','zone','sourceTris']),'states':{'R17':hashes(src),'off':hashes(off),'on':hashes(on),'reOn':hashes(reon)},'dynamicGIStats':on['stats']}
    assert r['sourceOffExact'] and r['offReturnExact'] and r['reOnExact'] and r['drawCountsAndSourceTrisExact'],r
    # Reflected wall receiver mask from mirrored framebuffer. Original reflection optics remain intact.
    marked=shot(tab,cam,True,True);r['mirrorReceiver']=diffmask(off,on,marked,'mirror')
    # Isolate direct material pass by disabling reflection optics for three otherwise identical captures.
    d0=shot(tab,cam,False,False,False);d1=shot(tab,cam,True,False,False);dm=shot(tab,cam,True,True,False)
    r['directReceiver']=diffmask(d0,d1,dm,'main')
    a=raw(off,'main');z=raw(on,'main');d=np.max(np.abs(a[:,:,:3].astype('i2')-z[:,:,:3].astype('i2')),2);mask=marker(dm,'main');r['mainWithMirror']={'changed3':int((d>=3).sum()),'outsideDirectMask3':int(((d>=3)&~mask).sum())}
    if name=='hero':# Linked switches must disable only added GI, preserving all other original effects.
     a=shot(tab,cam,True,False,True,False);z=shot(tab,cam,False,False,True,False);r['zoneLightLinkExact']=equal(a,z);assert r['zoneLightLinkExact']
    for n,img in [('off',off),('on',on),('masked-direct',dm)]:
     (out/f'{mode}-{name}-{n}.png').write_bytes(base64.b64decode(img['png'].split(',')[1]))
    r['directMaskPass']=r['directReceiver']['outsideAny']==0;r['mirrorMaskPass']=r['mirrorReceiver']['outsideAny']==0
    q['views'].append(r);save();print(mode,name,r['directReceiver'],r['mirrorReceiver'],flush=True)
   q['phaseChecks']=[]
   for phase in [.25,7.3]:
    cam=cams[3]['camera'];off=shot(tab,cam,False,False,False,True,phase);on=shot(tab,cam,True,False,False,True,phase)
    marker0=shot(tab,cam,True,True,False,True,phase);ret=shot(tab,cam,False,False,False,True,phase)
    reon=shot(tab,cam,True,False,False,True,phase)
    r={'phase':phase,'sourcePulse':on['stats']['pulse'],'actualTime':on['sceneTime'],'expectedPulse':float(.82+.18*np.sin(on['sceneTime']*7.+248*3.17)*np.sin(on['sceneTime']*19.+248)),'exactOffReturn':equal(off,ret),'exactReON':equal(on,reon),'direct':diffmask(off,on,marker0,'main')}
    assert abs(r['sourcePulse']-r['expectedPulse'])<1e-10 and off['sceneTime']==on['sceneTime']==ret['sceneTime']==reon['sceneTime']==phase and r['exactOffReturn'] and r['exactReON']
    q['phaseChecks'].append(r);save();print(mode,'actual emitter phase',phase,r,flush=True)
   tab.close();q['status']='SCOPED_PASS' if not q['errors'] and not q['http'] and all(x['directMaskPass'] and x['mirrorMaskPass'] for x in q['views']) and any(x['directReceiver']['changed3']>0 for x in q['views']) and all(x['direct']['outsideAny']==0 for x in q['phaseChecks']) and any(x['direct']['changed3']>0 for x in q['phaseChecks']) else 'HOLD'
  except Exception as e:q['status']='HOLD_ERROR';q['error']=str(e);print(mode,'ERROR',e,flush=True)
  save();c.close()
 b.close()
R['status']='SCOPED_PASS' if all(q['status']=='SCOPED_PASS' for q in R['runs']) else 'HOLD';save()
