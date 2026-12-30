from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib,numpy as np,base64,time
p=Path.cwd();source=json.load(open('native/receipt.json'));cams=json.load(open('../neon-city-r17-vct/r17-candidate/cameras-private.json'))
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(Path('NeonCityR18.html').read_bytes())==source['build']['candidateSha']
proof={'artifactSHA':source['build']['candidateSha'],'diagnosticOnly':True,'strictGateUnchanged':'HOLD: zero outside any changed RGB required','results':[]}
def save():Path('diagnostic-receipt.json').write_text(json.dumps(proof,indent=2))
def shot(tab,cam,on,debug,reflection,sparks=True,rubble=True):
 f=tab.evaluate('__cityFrames');tab.evaluate('([cam,on,debug,refl,sparks,rubble])=>{let q=__cityQA;q.pause(true);q.setCamera(...cam);q.seek(4);q.setRegions(true);q.setGpuSparks(sparks);q.setSparkLegacy(false);q.setSparkReflection(true);q.setNeon(true);q.setZone(true);q.setZoneLight(refl);q.setEffects(refl,true,true);q.setBloom(true);q.setBloomReflection(true);q.setNeonGI(true);q.setNeonGIDebug(0);q.setFacadeRelief(true);q.setFacadeAO(on);q.setFacadeAODebug(debug);q.setRubbleContact(rubble);q.step()}',[cam,on,debug,reflection,sparks,rubble]);tab.wait_for_function('f=>__cityFrames>f',arg=f,timeout=60000)
 return tab.evaluate('refl=>{const g=document.querySelector("canvas").getContext("webgl2");g.finish();const q=__cityQA.wetRead(refl);return {q,error:g.getError()}}',reflection)
def raw(x): assert x['error']==0;x=x['q'];return np.frombuffer(base64.b64decode(x['pixels']),np.uint8).reshape(x['h'],x['w'],4)
def trio(t,cam,refl,sp=True,ru=True):return [raw(shot(t,cam,on,dbg,refl,sp,ru)) for on,dbg in [(False,False),(True,False),(True,True)]]
def calc(a):
 off,on,marker=a;mask=np.all(marker[:,:,:3]==[251,3,247],axis=2)&~np.all(off[:,:,:3]==[251,3,247],axis=2);chg=np.any(on[:,:,:3]!=off[:,:,:3],axis=2);return mask,chg,chg&~mask
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for r in source['runs']:
  failed=[(v,k) for v in r['views'] for k in ('directReceiver','mirrorReceiver') if v[k]['outsideAny']]
  if not failed:continue
  wh={'landscape':(640,360),'portrait':(360,640)}[r['mode']];c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=r['mode']=='portrait');t=c.new_page();t.goto((p/'NeonCityR18.html').as_uri(),wait_until='commit');t.wait_for_function('window.__metaBootReady&&window.__cityQA&&window.__cityFrames>1',timeout=180000);t.evaluate('__cityQA.pause(true)')
  for v,k in failed:
   cam=[[0,6,-4],.12,.03,45] if v['view']=='hero' else cams[int(v['view'][1:])]['camera'];ref=k=='mirrorReceiver'
   # Replay the same five reflected prelude captures used by the frozen gate before direct-only reads.
   if not ref:
    for on,dbg in [(False,False),(True,False),(False,False),(True,False),(True,True)]:shot(t,cam,on,dbg,True)
   a=trio(t,cam,ref);mask,chg,bad=calc(a);n=int(bad.sum())
   case={'mode':r['mode'],'view':v['view'],'buffer':k,'originalFrozenOutside':v[k]['outsideAny'],'reproducedOutside':n,'reproducedCountExact':n==v[k]['outsideAny'],'variants':[]};proof['results'].append(case)
   for tag,sp,ru in [('sparksOff',False,True),('contactOff',True,False)]:
    z=trio(t,cam,ref,sp,ru);m,cg,bd=calc(z);recover=m&bad;disappear=~cg&bad;points=[]
    for y,x in np.argwhere(bad):
     points.append({'x':int(x),'y':int(y),'normal':[i[y,x,:3].tolist() for i in a],'variant':[i[y,x,:3].tolist() for i in z]})
    case['variants'].append({'tag':tag,'outsideAny':int(bd.sum()),'priorOutsideRecoveredExactMarker':int(recover.sum()),'priorOutsideChangeGone':int(disappear.sum()),'priorOutsideNowWithinExactMaskAndChanged':int((recover&cg).sum()),'points':points})
    save()
    if (recover.sum()==n or (recover|disappear).sum()==n) and not bd.any():break
   print(r['mode'],v['view'],k,n,[(z['tag'],z['outsideAny'],z['priorOutsideRecoveredExactMarker'],z['priorOutsideChangeGone'])for z in case['variants']],flush=True)
  c.close()
 b.close()
save()
