import time,json,hashlib,os,math
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent;f=root/'Folded-Observatory-Gravity-R7.html';out=root/'native-gravity-r7';out.mkdir(exist_ok=False);prior=Path(os.environ['R4_NATIVE_REFERENCE']);allr=[];start=time.monotonic()
def diff(a,b):
 x=np.array(Image.open(a).convert('RGB'),np.int16);y=np.array(Image.open(b).convert('RGB'),np.int16);d=np.abs(x-y);return {'changedPixels':int((np.max(d,axis=2)>0).sum()),'changedRGB3':int((np.max(d,axis=2)>=3).sum()),'meanAbs':float(d.mean()),'maxAbs':int(d.max()),'pixels':int(d.shape[0]*d.shape[1])}
with sync_playwright() as P:
 b=P.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 try:
  for ori,dim in [('landscape',(844,390)),('portrait',(390,844))]:
   t0=time.monotonic();ctx=b.new_context(viewport={'width':dim[0],'height':dim[1]},device_scale_factor=1,has_touch=True,is_mobile=True,offline=True);p=ctx.new_page();errors=[];req=[];log=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda q:req.append(q.url));p.on('console',lambda m:log.append({'type':m.type,'text':m.text}));p.goto(f.as_uri(),wait_until='load',timeout=25000);p.wait_for_function('window.ivwStatus?.frameCount>=1 || document.querySelector("#failure").style.display==="flex"',timeout=25000);s=p.evaluate('window.ivwStatus');
   if not s:raise RuntimeError('startup '+p.locator('#failure').inner_text()+str(errors)+str(log[-8:]))
   r={'orientation':ori,'viewport':dim,'startupSeconds':time.monotonic()-t0,'frames':{},'errors':errors,'requests':req,'console':log};print('READY',ori,r['startupSeconds'],s['gravity'],flush=True)
   def snap(name):
    q=p.evaluate('JSON.parse(JSON.stringify(ivwStatus))');path=out/(ori+'-'+name+'.png');p.screenshot(path=str(path),timeout=15000);a=np.array(Image.open(path).convert('RGB'));q['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();q['rgbStd']=float(a.std());q['after']=p.evaluate('JSON.parse(JSON.stringify(ivwStatus))');r['frames'][name]=q;return q
   def wait(pred,timeout=25000):p.wait_for_function(pred,timeout=timeout);return p.evaluate('JSON.parse(JSON.stringify(ivwStatus))')
   def target(name):return p.evaluate('name=>ivwProbe.projectActualTarget(name)',name)
   snap('start')
   if ori=='landscape':
    hit=target('wall');r['actualFirstRay']=hit
    if not hit:raise RuntimeError('initial source wall not visible')
    p.touchscreen.tap(hit['x'],hit['y']);one=wait("ivwStatus.gravity.manualRequest?.id==='twin-arches-593' && ivwStatus.gravity.up[0]<-.99");r['manualWall']=one['gravity'];snap('gravity-wall-start');print('MANUAL WALL',one['gravity']['manualRequest'],flush=True)
    f1=wait("ivwStatus.gravity.mode==='fall-wall'&&ivwStatus.gravity.velocity[0]>2",15000);snap('fall-wall');assert abs(f1['camPos'][0]-f1['gravity']['position'][0])<1e-9
    w=wait("ivwStatus.gravity.support?.id==='twin-arches-593' && ivwStatus.gravity.mode==='wall-ascent'",20000);r['actualWallSupport']=w['gravity'];snap('wall-landed');print('WALL SUPPORT',w['gravity']['support'],flush=True)
    a=wait("ivwStatus.gravity.mode==='wall-wait' && ivwStatus.gravity.transition===null",35000);snap('wall-ascent');print('WALL WAIT',a['gravity']['position'],flush=True)
    hit2=target('terrace');r['actualReturnRay']=hit2
    if not hit2:raise RuntimeError('source terrace not visible for manual gravity return')
    p.touchscreen.tap(hit2['x'],hit2['y']);two=wait("ivwStatus.gravity.manualRequest?.id==='lower-terrace-562'&&ivwStatus.gravity.up[1]>.99",15000);r['manualTerrace']=two['gravity'];snap('gravity-terrace-start');print('MANUAL TERRACE',two['gravity']['manualRequest'],flush=True)
    down=wait("ivwStatus.gravity.mode==='fall-terrace'&&ivwStatus.gravity.velocity[1]<-2",15000);snap('fall-terrace');assert abs(down['camPos'][1]-down['gravity']['position'][1])<1e-9
    l=wait("ivwStatus.gravity.support?.id==='lower-terrace-562'&&ivwStatus.gravity.mode==='terrace-return'",20000);r['actualLowerSupport']=l['gravity'];snap('terrace-landed');print('TERRACE SUPPORT',l['gravity']['support'],flush=True)
    c=wait("ivwStatus.gravity.cycle>=1&&ivwStatus.gravity.mode==='terrace-wait'",35000);r['cycle']=c['gravity']['cycle'];snap('physical-return');print('CYCLE',c['gravity']['position'],flush=True)
   else:
    hit=target('wall');r['actualInspectRay']=hit
    if not hit:raise RuntimeError('portrait actual wall target unavailable')
    cdp=ctx.new_cdp_session(p);x,y=hit['x'],hit['y'];cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]});p.wait_for_timeout(650);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});sel=wait('!!ivwStatus.inspection',12000);snap('long-touch-inspection');r['inspection']=sel['inspection'];print('INSPECT',sel['inspection']['group'],flush=True)
    x,y=dim[0]/2,dim[1]/2
    def touch(t,pts):cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':a,'y':c,'id':i+1} for i,(a,c) in enumerate(pts)]})
    d=sel['inspection']['dist'];touch('touchStart',[(x-45,y),(x+45,y)]);touch('touchMove',[(x-90,y),(x+90,y)]);touch('touchEnd',[]);z=wait(f'ivwStatus.inspection.dist<{d!r}',12000);r['pinch']=z['inspection'];snap('inspect-pinch');yaw=z['inspection']['yaw'];touch('touchStart',[(x-80,y)]);touch('touchMove',[(x+80,y+12)]);touch('touchEnd',[]);o=wait(f'Math.abs(ivwStatus.inspection.yaw-({yaw!r}))>.5',12000);r['orbit']=o['inspection'];snap('inspect-orbit');p.touchscreen.tap(int(x),int(y));ret=wait('!ivwStatus.inspection && ivwStatus.returnRecord?.exact',12000);r['returnRecord']=ret['returnRecord'];snap('inspect-return');print('INSPECT RETURN',r['returnRecord']['exact'],flush=True)
    # Auto uses exact same physical predictor and fixed step, no test injection.
    a=wait("ivwStatus.gravity.support?.id==='twin-arches-593'",35000);r['autoWallSupport']=a['gravity'];snap('auto-wall-supported');print('AUTO WALL',a['gravity']['support']['id'],flush=True)
    d=wait("ivwStatus.gravity.support?.id==='lower-terrace-562'&&ivwStatus.gravity.mode==='terrace-return'",45000);r['autoTerraceSupport']=d['gravity'];snap('auto-floor-supported');print('AUTO TERRACE',d['gravity']['support']['id'],flush=True)
   # Same original scene pose at t=0, matched original R4 exact artifact.
   prev=p.evaluate('ivwStatus.frameCount');p.evaluate('ivwProbe.referencePose(0)');wait(f'ivwStatus.frameCount>{prev} && ivwStatus.gravity.reference===true && ivwStatus.logical===0',20000);snap('r4-reference');r['r4VisualSamePose']=diff(prior/(ori+'-fixed.png'),out/(ori+'-r4-reference.png'));print('R4 REFERENCE',r['r4VisualSamePose'],flush=True)
   r['httpRequests']=[q for q in req if q.startswith('http')];r['glErrors']=sum(x.get('glError',0) for x in r['frames'].values());r['elapsed']=time.monotonic()-t0;r['sameCameraPhysics']=all(f['gravity']['reference'] or f['inspection'] or np.max(np.abs(np.array(f['camPos'])-np.array(f['gravity']['position'])))<1e-9 for f in r['frames'].values());allr.append(r);(out/(ori+'-receipt.json')).open('x').write(json.dumps(r,ensure_ascii=False,indent=2));ctx.close()
   if r['httpRequests'] or errors or r['glErrors'] or not r['sameCameraPhysics'] or r['r4VisualSamePose']['changedPixels']!=0:raise RuntimeError('native errors or source art regression')
 finally:b.close()
(out/'summary.json').open('x').write(json.dumps({'htmlSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'elapsed':time.monotonic()-start,'actual':allr},ensure_ascii=False,indent=2));print('COMPLETE',time.monotonic()-start,flush=True)
