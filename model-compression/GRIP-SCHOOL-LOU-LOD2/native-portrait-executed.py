import time, json, hashlib,sys,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
r=Path(__file__).resolve().parent; f=r/'Lou-Source-LOD2-Candidate-R2.html';out=r/'native-r2e';out.mkdir(exist_ok=False);allr=[]
start=time.monotonic()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 try:
  for ori,dim in [('portrait',(390,844))]:
   t0=time.monotonic();ctx=browser.new_context(viewport={'width':dim[0],'height':dim[1]},device_scale_factor=1,has_touch=True,is_mobile=True,offline=True);page=ctx.new_page();errors=[];requests=[];con=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda q:requests.append(q.url));page.on('console',lambda m:con.append({'type':m.type,'text':m.text}));page.goto(f.as_uri(),wait_until='load',timeout=20000);page.wait_for_function('window.louPreviewStatus?.frameCount>=2 || document.querySelector("#error").style.display==="flex"',timeout=25000);status=page.evaluate('window.louPreviewStatus');
   if not status:raise RuntimeError('STARTUP '+page.locator('#error').inner_text()+str(errors)+str(con[-8:]))
   rr={'orientation':ori,'viewport':dim,'firstFrameObservedSeconds':time.monotonic()-t0,'first':status,'clips':{},'views':[]};print('READY',ori,rr['firstFrameObservedSeconds'],status['clip'],flush=True)
   def snap(n):
    a=page.evaluate('''()=>{const g=louPreview.renderer.getContext();g.finish();return {status:JSON.parse(JSON.stringify(louPreviewStatus)),glError:g.getError(),tris:louPreview.renderer.info.render.triangles,camera:louPreview.cam.position.toArray()}}''');path=out/(ori+'-'+n+'.png');page.screenshot(path=str(path),timeout=10000);b=page.evaluate('window.louPreviewStatus');im=np.array(Image.open(path).convert('RGB'));a.update({'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'rgbStd':float(im.std()),'afterClip':b['clip'],'afterTime':b['t']});return a
   rr['views'].append(snap('first'))
   if ori=='landscape':
    clips=page.evaluate('louPreview.report.clips');print(clips,flush=True)
    # Natural animation loop with actual per-clip screen capture and no forced test state.
    for name,d in clips:
     page.wait_for_function('''a=>louPreviewStatus.clip===a[0]&&louPreviewStatus.t>=a[1]&&louPreviewStatus.t<a[2]''',arg=[name,.15,d*.62],timeout=40000);a=snap(name+'-a');
     page.wait_for_function('''a=>louPreviewStatus.clip===a[0]&&louPreviewStatus.t>=a[1]&&louPreviewStatus.t<a[2]''',arg=[name,d*.65,d*.97],timeout=40000);b=snap(name+'-b');
     m=np.array(Image.open(out/(ori+'-'+name+'-a.png')).convert('RGB'),dtype=np.int16);n=np.array(Image.open(out/(ori+'-'+name+'-b.png')).convert('RGB'),dtype=np.int16);diff=int((np.max(np.abs(m-n),axis=2)>=3).sum());rr['clips'][name]={'a':a,'b':b,'changedRGB3Pixels':diff};print('CLIP',name,diff,a['status']['t'],b['status']['t'],a['afterClip'],b['afterClip'],flush=True)
   else:
    # Actual projected skin ray target at torso, using current source camera.
    pos=page.evaluate('''()=>{const T=THREE,a=louPreview.actor,b=a.bones.find(b=>b.name==='spine_03'),c=louPreview.cam;a.root.updateMatrixWorld(true);let p=b.getWorldPosition(new T.Vector3()).project(c);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}}''');page.touchscreen.tap(pos['x'],pos['y']);page.wait_for_function('louPreviewStatus.focused===true',timeout=8000);focus=page.evaluate('louPreviewStatus');rr['focus']=focus;rr['views'].append(snap('focus'))
    # True two-touch CDP pinch, followed by orbit drag and return via ordinary touch.
    cdp=ctx.new_cdp_session(page);xy=(dim[0]*.5,dim[1]*.5);x,y=xy
    def touch(typ,points):cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':a,'y':b,'id':i+1} for i,(a,b) in enumerate(points)]})
    touch('touchStart',[(x-35,y),(x+35,y)]);touch('touchMove',[(x-80,y),(x+80,y)]);touch('touchEnd',[]);page.wait_for_timeout(300);pinch=page.evaluate('louPreviewStatus');rr['pinch']=pinch;rr['views'].append(snap('pinch'));print('PINCH',focus['camera']['dist'],pinch['camera']['dist'],flush=True)
    # Orbit with one physical touch through the canvas, retain same focus transaction.
    touch('touchStart',[(x-80,y)]);touch('touchMove',[(x+100,y+15)]);touch('touchEnd',[]);page.wait_for_timeout(200);rr['orbit']=page.evaluate('louPreviewStatus');rr['views'].append(snap('orbit'))
    page.touchscreen.tap(dim[0]//2,dim[1]//2);page.wait_for_function('louPreviewStatus.focused===false&&!!louPreviewStatus.returned',timeout=8000);ret=page.evaluate('louPreviewStatus');rr['returned']=ret;rr['views'].append(snap('returned'))
    if ret['returned']!=focus['saved']:raise AssertionError('inspect txn data mismatch')
    if not pinch['camera']['dist']<focus['camera']['dist'] or abs(rr['orbit']['camera']['yaw']-pinch['camera']['yaw'])<.5:raise AssertionError('pinch/orbit not effective')
    print('RETURN',ret['returned']==focus['saved'], 'orbit',rr['orbit']['camera']['yaw']-pinch['camera']['yaw'],flush=True)
    name='push_turntable';d=1.6
    page.wait_for_function('''()=>louPreviewStatus.clip==='push_turntable'&&louPreviewStatus.t>=.10&&louPreviewStatus.t<.30''',timeout=40000);a=snap(name+'-a')
    page.wait_for_function('''()=>louPreviewStatus.clip==='push_turntable'&&louPreviewStatus.t>=.56&&louPreviewStatus.t<.83''',timeout=40000);b=snap(name+'-b')
    m=np.array(Image.open(out/(ori+'-'+name+'-a.png')).convert('RGB'),dtype=np.int16);n=np.array(Image.open(out/(ori+'-'+name+'-b.png')).convert('RGB'),dtype=np.int16);diff=int((np.max(np.abs(m-n),axis=2)>=3).sum());rr['clips'][name]={'a':a,'b':b,'changedRGB3Pixels':diff};print('CLIP',name,diff,a['status']['t'],b['status']['t'],a['afterClip'],b['afterClip'],flush=True)
   rr['errors']=errors;rr['console']=con;rr['requests']=requests;rr['httpRequests']=[q for q in requests if q.startswith('http')];rr['elapsed']=time.monotonic()-t0;allr.append(rr)
   with (out/(ori+'-receipt.json')).open('x') as g:json.dump(rr,g,ensure_ascii=False,indent=2)
   if errors or rr['httpRequests'] or any(v['glError'] for v in rr['views']) or any(q['changedRGB3Pixels']<10 or q['a']['status']['clip']!=k or q['b']['status']['clip']!=k or q['a']['afterClip']!=k or q['b']['afterClip']!=k for k,q in rr['clips'].items()):raise RuntimeError('native gate failure')
   ctx.close()
 finally:browser.close()
with (out/'summary.json').open('x') as g:json.dump({'htmlSha256':hashlib.sha256(f.read_bytes()).hexdigest(),'elapsed':time.monotonic()-start,'orientations':[{k:v for k,v in r.items() if k not in ['console','views','clips']} for r in allr]},g,indent=2)
print('ALL NATIVE DONE',time.monotonic()-start,flush=True)
