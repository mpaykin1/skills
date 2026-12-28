import time,json,hashlib,traceback,os,math
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent;f=root/'Folded-Observatory-R4.html';out=root/'browser-native-r4';out.mkdir(exist_ok=False);allr=[];start=time.monotonic()
def diff(a,b):
 x=np.array(Image.open(a).convert('RGB'),np.int16);y=np.array(Image.open(b).convert('RGB'),np.int16);d=np.abs(x-y);return {'changedRGB3':int((np.max(d,axis=2)>=3).sum()),'meanAbs':float(d.mean()),'maxAbs':int(d.max()),'pixels':int(d.shape[0]*d.shape[1])}
with sync_playwright() as P:
 browser=P.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 try:
  for ori,dim in [('landscape',(844,390)),('portrait',(390,844))]:
   t0=time.monotonic();ctx=browser.new_context(viewport={'width':dim[0],'height':dim[1]},device_scale_factor=1,has_touch=True,is_mobile=True,offline=True);page=ctx.new_page();errors=[];req=[];log=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda q:req.append(q.url));page.on('console',lambda m:log.append({'type':m.type,'text':m.text}));page.goto(f.as_uri(),wait_until='load',timeout=25000);page.wait_for_function('window.ivwStatus?.frameCount>=1 || document.querySelector("#failure").style.display==="flex"',timeout=35000);s=page.evaluate('window.ivwStatus');
   if not s:raise RuntimeError('startup '+page.locator('#failure').inner_text()+str(errors)+str(log[-5:]))
   r={'orientation':ori,'viewport':dim,'startupSeconds':time.monotonic()-t0,'frames':{},'errors':errors,'requests':req,'console':log};print('READY',ori,r['startupSeconds'],s,flush=True)
   def shot(name):
    a=page.evaluate('JSON.parse(JSON.stringify(ivwStatus))');path=out/(ori+'-'+name+'.png');page.screenshot(path=str(path),timeout=20000);im=np.array(Image.open(path).convert('RGB'));a['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();a['rgbStd']=float(im.std());a['after']=page.evaluate('JSON.parse(JSON.stringify(ivwStatus))');r['frames'][name]=a;return path
   def state_call(expr,pred):
    before=page.evaluate('ivwStatus.frameCount');page.evaluate(expr);page.wait_for_function(f'ivwStatus.frameCount>{before} && ({pred})',timeout=20000);return page.evaluate('JSON.parse(JSON.stringify(ivwStatus))')
   shot('live-initial');base=page.evaluate('ivwStatus.logical');page.wait_for_function('a=>ivwStatus.logical>=a',arg=base+.30,timeout=30000);shot('live-motion');r['liveMotion']=diff(out/(ori+'-live-initial.png'),out/(ori+'-live-motion.png'));print('LIVE',ori,r['liveMotion'],flush=True)
   state_call('ivwProbe.freeze(0)','ivwStatus.logical===0 && !ivwStatus.inspection');shot('fixed')
   if ori=='landscape':
    state_call('ivwProbe.rotorAt(.85)','ivwStatus.logical===0 && Math.abs(ivwStatus.rotorAngle-.85)<1e-9');shot('rotor');r['rotorOnly']=diff(out/(ori+'-fixed.png'),out/(ori+'-rotor.png'));print('ROTOR',r['rotorOnly'],flush=True)
    state_call('ivwProbe.freeze(0);ivwProbe.edges(false)','ivwStatus.logical===0 && ivwStatus.rotorAngle===0');shot('edge-off');r['edgeOnly']=diff(out/(ori+'-fixed.png'),out/(ori+'-edge-off.png'));state_call('ivwProbe.edges(true)','ivwStatus.logical===0');shot('edge-return');r['edgeReturn']=diff(out/(ori+'-fixed.png'),out/(ori+'-edge-return.png'));print('EDGE',r['edgeOnly'],r['edgeReturn'],flush=True)
    t=(24-13)/2.7
    a=t-.0002;b=t+.0002
    state_call(f'ivwProbe.freeze({a!r})',f'Math.abs(ivwStatus.logical-{a!r})<1e-9');shot('seam-before');state_call(f'ivwProbe.freeze({b!r})',f'Math.abs(ivwStatus.logical-{b!r})<1e-9');shot('seam-after');r['seam']=diff(out/(ori+'-seam-before.png'),out/(ori+'-seam-after.png'));print('SEAM',r['frames']['seam-before']['cell'],r['frames']['seam-after']['cell'],r['seam'],flush=True)
   else:
    # Fixed original frame enables exact restoration. Ordinary physical screen taps only, no diagnostic pick injection.
    coords=[(.5,.5),(.49,.39),(.55,.43),(.42,.55),(.65,.53),(.38,.35)]
    selection=None
    for x,y in coords:
     page.touchscreen.tap(int(dim[0]*x),int(dim[1]*y));
     try:page.wait_for_function('!!ivwStatus.inspection',timeout=3500);selection=page.evaluate('ivwStatus.inspection');break
     except Exception:pass
    if not selection:raise RuntimeError('no actual architecture hit at visible frame')
    r['selected']=selection;shot('inspect');print('PICK',selection,flush=True)
    cdp=ctx.new_cdp_session(page);x,y=dim[0]*.5,dim[1]*.52
    def touch(typ,points):cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':a,'y':b,'id':i+1} for i,(a,b) in enumerate(points)]})
    old=page.evaluate('ivwStatus.frameCount');touch('touchStart',[(x-45,y),(x+45,y)]);touch('touchMove',[(x-95,y),(x+95,y)]);touch('touchEnd',[]);page.wait_for_function(f'ivwStatus.frameCount>{old} && ivwStatus.inspection.dist<{selection["dist"]!r}',timeout=12000);shot('pinch');pinch=page.evaluate('ivwStatus.inspection');r['pinch']=pinch;print('PINCH',selection['dist'],pinch['dist'],selection['actualDist'],pinch['actualDist'],flush=True)
    old=page.evaluate('ivwStatus.frameCount');touch('touchStart',[(x-85,y)]);touch('touchMove',[(x+90,y+14)]);touch('touchEnd',[]);page.wait_for_function(f'ivwStatus.frameCount>{old} && Math.abs(ivwStatus.inspection.yaw-{pinch["yaw"]!r})>.5',timeout=12000);shot('orbit');orbit=page.evaluate('ivwStatus.inspection');r['orbit']=orbit;print('ORBIT',orbit['yaw']-pinch['yaw'],flush=True)
    old=page.evaluate('ivwStatus.frameCount');page.touchscreen.tap(dim[0]//2,dim[1]//2);page.wait_for_function(f'ivwStatus.frameCount>{old} && !ivwStatus.inspection && ivwStatus.returnRecord?.exact',timeout=15000);shot('return');r['returnPixel']=diff(out/(ori+'-fixed.png'),out/(ori+'-return.png'));r['returnTxn']=page.evaluate('ivwStatus.returnRecord');print('RETURN',r['returnTxn']['exact'],r['returnPixel'],flush=True)
   r['httpRequests']=[q for q in req if q.startswith('http')];r['elapsedSeconds']=time.monotonic()-t0;r['glErrors']=sum(x.get('glError',0) for x in r['frames'].values());allr.append(r);withfile=out/(ori+'-receipt.json');withfile.open('x').write(json.dumps(r,ensure_ascii=False,indent=2));ctx.close()
   if errors or r['httpRequests'] or r['glErrors'] or any(v['rgbStd']<5 for v in r['frames'].values()):raise RuntimeError('native errors or blank frame')
 finally:browser.close()
with (out/'summary.json').open('x') as h:json.dump({'SHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'elapsedSeconds':time.monotonic()-start,'actual':allr},h,ensure_ascii=False,indent=2)
print('COMPLETE',time.monotonic()-start,flush=True)
