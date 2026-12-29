from pathlib import Path
from playwright.sync_api import sync_playwright
import numpy as np, json, base64, io, hashlib
from PIL import Image
P=Path(__file__).resolve().parent
out=P/'native';out.mkdir(exist_ok=True);results=[]
def expected(n):
 a=np.zeros((64,4),np.float32)
 a[:,3]=-1-np.arange(64)%55
 for k in range(n):
  for i,p in enumerate(a):
   nxt=p[3]+1
   if nxt<=0 or nxt>=30+(i*17)%49:
    p[:3]=0;p[3]=min(nxt,0);continue
   v=np.array([((i*37)%101-50)*.023,.8+((i*19)%89)*.021,((i*43)%97-48)*.024],np.float32)
   p[:3]+=v/60+np.array([0,-3.6*(p[3]+.5)/3600,0],np.float32);p[3]=nxt
 return a.ravel()
for label,w,h in [('land',480,320),('port',320,480)]:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=label=='port',has_touch=label=='port')
  err=[];net=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('console',lambda m:err.append(m.text) if m.type=='error' else None);page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
  def load(path,new):
   page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=90000);page.wait_for_function("window.__tideline && document.getElementById('loading').classList.contains('done')",timeout=90000)
   page.evaluate("""isNew=>{let d=__tideline;Object.assign(d.flags,{metaPaused:true,metaKeepQuality:true,metaDeterministic:true,metaFixedTime:42});d.set({autopilot:false,time:19.7,clouds:.38,rain:0,wind:1.2,waveHeight:.34,foam:.14,exposure:1.2});d.settle();d.look(0,5,-13,5.4,4.5,-23.1);if(isNew){d.metaSparks.manual=true;d.metaSparks.enabled=false;d.metaSparks.reset();}}""",new)
  def capture(name,enabled=None,bloom=True,reflect=True):
   img=page.evaluate("""([enabled,bloom,reflect])=>{let d=__tideline;if(enabled!==null)d.metaSparks.enabled=enabled;d.hdrMode(true,bloom,.8);d.hdrReflect(reflect);d.tick();return d.metaPNG()}""",[enabled,bloom,reflect]);data=base64.b64decode(img.split(',')[1]);(out/f'{label}-{name}.png').write_bytes(data);return np.array(Image.open(io.BytesIO(data)).convert('RGB')).astype(np.int16)
  load(P.parent/'tide-cinematic-r2/Tide3.html',False);source=capture('source')
  load(P/'source/Tideline-Standalone.html',True);baseline=capture('off',False)
  print(label,'source exact',bool(np.array_equal(source,baseline)),page.evaluate("__tideline.metaSparks.state()"),flush=True)
  status=page.evaluate("__tideline.metaSparks.state()");assert status['supported'],status
  checks=[]
  for n in [0,1,31,80,180]:
   got=page.evaluate("n=>{let s=__tideline.metaSparks;s.reset();s.advance(n);return s.read()}",n);diff=np.max(np.abs(np.array(got)-expected(n)));checks.append([n,float(diff)]);assert diff<1e-5,checks
  page.evaluate("__tideline.metaSparks.reset();__tideline.metaSparks.advance(80)")
  before=page.evaluate("__tideline.metaSparks.read()")
  on=capture('on',True);no_bloom=capture('no-bloom',True,False);no_ref=capture('no-reflection',True,True,False)
  off=capture('return-off',False);off_no_bloom=capture('off-no-bloom',False,False);off_no_ref=capture('off-no-ref',False,True,False);reon=capture('reon',True)
  mirror=page.evaluate("""()=>{const d=__tideline,s=d.metaSparks; s.enabled=false;d.tick();const a=d.hdrMirror();s.enabled=true;d.tick();const b=d.hdrMirror();let pixels=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])pixels++;return pixels;}""")
  after=page.evaluate("__tideline.metaSparks.read()");ticks=page.evaluate("__tideline.metaSparks.state().ticks")
  def delta(a,b):return int((np.abs(a-b).max(2)>=3).sum())
  r=dict(orientation=label,sourceExact=bool(np.array_equal(source,baseline)),exactOff=bool(np.array_equal(off,baseline)),exactReon=bool(np.array_equal(on,reon)),gpuCpuChecks=checks,ticks=ticks,noRenderMutation=before==after,visiblePixels=delta(on,off),bloomInteraction=delta(on-off,no_bloom-off_no_bloom),reflectionInteraction=delta(on-off,no_ref-off_no_ref),mirrorTargetChangedPixels=mirror,gl=page.evaluate("__tideline.metaState().gl"),errors=err,network=net)
  print(r,flush=True);results.append(r);(out/'receipt.json').write_text(json.dumps(results,indent=2));b.close()
