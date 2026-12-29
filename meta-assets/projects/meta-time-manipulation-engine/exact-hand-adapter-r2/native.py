import functools,http.server,threading,json,hashlib,os,time,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
P=Path(__file__).resolve().parent;root=P.parent;O=P/'native';O.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
http=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root))); threading.Thread(target=http.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{http.server_port}';report={'scope':'Actual source GLB components/materials and independent rigid activation in WebGL2 laboratory, not finger rig or game integration.','runs':[]};start=time.monotonic()
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/tmp/astra-veil-qa/browser/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for name,vp,touch in [('landscape',{'width':720,'height':450},False),('portrait',{'width':390,'height':700},True)]:
   ctx=br.new_context(viewport=vp,device_scale_factor=1,has_touch=touch);page=ctx.new_page();cdp=ctx.new_cdp_session(page) if touch else None;errs=[];req=[];r={'orientation':name,'errors':errs,'externalRequests':req,'frames':{},'states':{}};report['runs'].append(r);page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' else None);page.on('request',lambda x:req.append(x.url) if not x.url.startswith(origin) else None)
   try:
    page.goto(origin+'/exact-hand-adapter-r2/preview.html',wait_until='domcontentloaded');page.wait_for_function('window.qaReady!==undefined',timeout=120000,polling=250);r['ready']=page.evaluate('qaReady');r['counts']=page.evaluate('qa.probe()');assert r['ready']['gl']==0 and r['ready']['counts']['draws']==10 and r['counts']['triangles']==[454848,563232];
    def snap(k,expression=None):
     if expression:
      d=page.evaluate(expression);assert d['gl']==0; r['states'][k]=d
     b=base64.b64decode(page.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]'));f=O/f'{name}-{k}.png';f.write_bytes(b);r['frames'][k]=hashlib.sha256(b).hexdigest();return np.array(Image.open(f).convert('RGB'))
    rest=snap('rest');assert np.unique(rest.reshape(-1,3),axis=0).shape[0]>1000
    left=snap('left-only','qa.draw("source",0)');right=snap('right-only','qa.draw("source",1)');bg=rest[0,0];lm=np.any(left!=bg,axis=2);rm=np.any(right!=bg,axis=2);assert lm.sum()>1000 and rm.sum()>1000 and not np.any(lm&rm),(lm.sum(),rm.sum(),(lm&rm).sum());r['silhouette']={'left':int(lm.sum()),'right':int(rm.sum()),'overlap':int((lm&rm).sum())}
    spec=snap('spec-off','qa.draw("spec-off")');tang=snap('tangent-off','qa.draw("tangent-off")');d1=np.any(spec!=rest,axis=2);d2=np.any(tang!=rest,axis=2);r['materialProof']={'specChangedPixels':int(d1.sum()),'specOutsideLeft':int((d1&~lm).sum()),'tangentChangedPixels':int(d2.sum()),'tangentOutsideLeft':int((d2&~lm).sum()),'specMaxRGB':int(np.abs(spec.astype(int)-rest).max()),'tangentMaxRGB':int(np.abs(tang.astype(int)-rest).max())}; assert d1.sum()>0 and d2.sum()>0 and not (d1&~lm).any() and not (d2&~lm).any()
    re=snap('reon','qa.draw("source")');assert np.array_equal(re,rest)
    def down(i):
     if touch:cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':vp['width']*(.25 if i==0 else .75),'y':vp['height']*.8,'id':1}]})
     else:page.keyboard.down('KeyR' if i==0 else 'KeyF')
    def up(i):
     if touch:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     else:page.keyboard.up('KeyR' if i==0 else 'KeyF')
    for i in [0,1]:
     down(i);v=snap(f'action{i}','qa.tick(18)');a=page.evaluate('qa.probe()');assert a['phases']==([1,0] if i==0 else [0,1]);assert np.any(v!=rest);protected=rm if i==0 else lm;assert not (np.any(v!=rest,axis=2)&protected).any();up(i);rr=snap(f'return{i}','qa.tick(18)');assert np.array_equal(rr,rest);r['states'][f'gesture{i}']={'differentPixels':int(np.any(v!=rest,axis=2).sum()),'returnExact':True,'protectedOtherPixelsChanged':0,'actualInput':'touch' if touch else 'keyboard'}
    r['glState']=page.evaluate('qa.stateTest()');assert r['glState']['same'] and r['glState']['gl']==0;assert not errs and not req,(errs,req);r['status']='PASS_SCOPED'
   except Exception as e:r['status']='HOLD';r['fatal']=str(e);print(name,'HOLD',str(e),errs,flush=True)
   print(name,r.get('status'),r.get('silhouette'),r.get('materialProof'),flush=True);(O/'receipt.json').write_text(json.dumps(report,indent=2));ctx.close()
  br.close()
finally:http.shutdown();http.server_close();report['seconds']=time.monotonic()-start;(O/'receipt.json').write_text(json.dumps(report,indent=2))
assert all(x['status']=='PASS_SCOPED' for x in report['runs'])
