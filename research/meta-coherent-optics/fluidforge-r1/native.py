from pathlib import Path
from playwright.sync_api import sync_playwright
import numpy as np, json,base64,io,hashlib,time
from PIL import Image
from reference import simulate
P=Path(__file__).resolve().parent;out=P/'native';out.mkdir(exist_ok=True);rs=[]
source=P.parent/'tide-cinematic-r3-sparks/source/Tideline-Standalone.html'
events={1:(64,64,.23,4),32:(3,70,-.09,3)};ticks=[0,1,8,32,64,128,256,512];ref,_=simulate(events,ticks)
def delta(a,b):return int((np.abs(a.astype(np.int16)-b.astype(np.int16)).max(2)>=3).sum())
def arr(v):return np.array(v,dtype=np.float32).reshape(128,128,4)
for label,w,h in [('land',600,420),('port',390,700)]:
 with sync_playwright() as p:
  br=p.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  page=br.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=label=='port',has_touch=label=='port');err=[];net=[]
  page.on('pageerror',lambda e:err.append(str(e)));page.on('console',lambda m:err.append(m.text) if m.type=='error' else None);page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
  def load(path,new):
   t=time.monotonic();page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=90000);page.wait_for_function("window.__tideline && document.getElementById('loading').classList.contains('done')",timeout=90000)
   if new:page.wait_for_function("document.documentElement.dataset.tideBoot==='READY'",timeout=90000)
   cold=time.monotonic()-t
   coldContact=page.evaluate("()=>__tideline.rippleContacts?.()||null");coldState=page.evaluate("()=>__tideline.metaRipple?.state()||null")
   page.evaluate("""isNew=>{let d=__tideline;Object.assign(d.flags,{metaPaused:true,metaKeepQuality:true,metaDeterministic:true,metaFixedTime:42});d.set({autopilot:false,time:14.5,clouds:.55,rain:0,wind:.28,waveHeight:.08,foam:0,exposure:1.2});d.settle();d.look(0,5,-11,1,0,-18);d.metaSparks.manual=true;d.metaSparks.enabled=false;d.metaSparks.reset();if(isNew){d.metaRipple.manual=true;d.metaRipple.enabled=false;d.metaRipple.reset();}}""",new)
   return cold,coldContact,coldState
  def capture(name,enabled=None,bloom=True,reflect=True,refract=True,cam=None):
   img=page.evaluate("""([enabled,bloom,reflect,refract,cam])=>{let d=__tideline;if(cam)d.look(...cam);if(enabled!==null)d.metaRipple.enabled=enabled;d.hdrMode(true,bloom,.8);d.hdrReflect(reflect);if(d.hdrRefraction)d.hdrRefraction(refract);d.tick();return d.metaPNG()}""",[enabled,bloom,reflect,refract,cam]);data=base64.b64decode(img.split(',')[1]);(out/f'{label}-{name}.png').write_bytes(data);return np.array(Image.open(io.BytesIO(data)).convert('RGB'),dtype=np.int16)
  load(source,False);src=capture('source')
  cold,contacts,cstate=load(P/'Tide4.html',True);base=capture('off',False);sourceExact=bool(np.array_equal(src,base))
  print(label,'source exact',sourceExact,'cold',cold,'hull cold events',contacts,flush=True);assert sourceExact
  checks=[];page.evaluate("()=>{let g=__tideline.metaRipple;g.enabled=true;g.reset()}")
  v=arr(page.evaluate("__tideline.metaRipple.read()"));assert np.all(v==0)
  start=0
  for n in ticks[1:]:
   if start==0:page.evaluate("__tideline.metaRipple.queueCell(64,64,.23,4,'cpu-gate')")
   if start<32<=n:
    page.evaluate("n=>__tideline.metaRipple.advance(n)",31-start);page.evaluate("__tideline.metaRipple.queueCell(3,70,-.09,3,'edge-gate')");start=31
   page.evaluate("n=>__tideline.metaRipple.advance(n)",n-start);start=n
   a=arr(page.evaluate("__tideline.metaRipple.read()"));hh,vv=ref[n];diff=[float(np.max(np.abs(a[:,:,0]-hh))),float(np.max(np.abs(a[:,:,1]-vv)))];checks.append({'tick':n,'maxH':diff[0],'maxV':diff[1],'compared':2*128*128,'finite':bool(np.isfinite(a).all()),'peakHeight':float(abs(a[:,:,0]).max()),'peakVelocity':float(abs(a[:,:,1]).max())});print(label,'gpu',checks[-1],flush=True);assert max(diff)<1e-4 and np.isfinite(a).all() and not np.any(abs(a[:,:,0])>5)
  negatives=page.evaluate("""()=>{let g=__tideline.metaRipple;return [g.queueCell(0,64,.2,3),g.queueCell(64,64,1,3),g.queueCell(64,64,.2,0),g.queueCell(64,64,.2,13),g.queueCell(64,64,NaN,3),g.queueWorld(1000,1000,.2,.6)].map(x=>!x)}""");assert all(negatives)
  page.evaluate("""()=>{let d=__tideline,g=d.metaRipple;g.reset();g.enabled=true;g.queueWorld(1,-18,.28,1.0,'visual');g.advance(28)}""")
  before=arr(page.evaluate("__tideline.metaRipple.read()"));on=capture('on',True);no_ref=capture('on-no-reflect',True,True,False);no_refr=capture('on-no-refract',True,True,True,False);no_bloom=capture('on-no-bloom',True,False)
  off=capture('return-off',False);off_ref=capture('off-no-reflect',False,True,False);off_refr=capture('off-no-refract',False,True,True,False);off_bloom=capture('off-no-bloom',False,False);reon=capture('reon',True)
  after=arr(page.evaluate("__tideline.metaRipple.read()"));noMutation=bool(np.array_equal(before,after))
  # Source water ray, actual trusted mouse/touch, fixed actor pose and one new real event.
  page.evaluate("()=>{let d=__tideline;d.metaRipple.reset();d.metaRipple.enabled=true;d.metaRipple.manual=true;d.look(0,5,-11,1,0,-18);d.tick();document.getElementById('panel').classList.add('collapsed')}")
  if label=='port':page.touchscreen.tap(w/2,h/2)
  else:page.mouse.click(w/2,h/2)
  pending=page.evaluate("__tideline.metaRipple.state()");assert pending['pending']>0,pending
  page.evaluate("__tideline.metaRipple.advance(24)");touch=capture('real-touch-ripple',True);touchstate=page.evaluate("__tideline.metaRipple.state()");assert touchstate['events']>=1 and touchstate['lastEvent']['source']=='touch'
  # Exact source hull vertex selection and actual cold observation, not a fabricated waypoint.
  if not contacts or not contacts['count']:
   # Actual deterministic source motion over time, only if cold didn't observe contact.
   page.evaluate("()=>{let d=__tideline;d.metaRipple.reset();d.metaRipple.manual=false;}")
   for i in range(35):
    page.evaluate("t=>{let d=__tideline;d.flags.metaFixedTime=t;d.tick()}",i*.096)
    contacts=page.evaluate("__tideline.rippleContacts()")
    if contacts['count']>0:break
   cstate=page.evaluate("__tideline.metaRipple.state()")
  result={'orientation':label,'cold_s':cold,'source_exact':sourceExact,'off_return_exact':bool(np.array_equal(src,off)),'on_return_exact':bool(np.array_equal(on,reon)),'sim_not_mutated_by_render':noMutation,'checks':checks,'negative':negatives,'changed_pixels':delta(on,off),'reflection_interaction':delta(on-off,no_ref-off_ref),'refraction_interaction':delta(on-off,no_refr-off_refr),'bloom_interaction':delta(on-off,no_bloom-off_bloom),'touch_state':touchstate,'touch_visible':delta(touch,off),'hull_contact':contacts,'hull_state':cstate,'gl':page.evaluate("__tideline.metaState().gl"),'errors':err,'http':net}
  print(label,'result',result,flush=True);rs.append(result);(out/'receipt.json').write_text(json.dumps(rs,indent=2));assert sourceExact and result['off_return_exact'] and result['on_return_exact'] and noMutation and result['changed_pixels']>30 and result['reflection_interaction']>10 and result['refraction_interaction']>10 and contacts and contacts['count']>0 and not err and not net and result['gl']==0
  br.close()
