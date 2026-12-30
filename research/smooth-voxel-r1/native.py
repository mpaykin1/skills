from pathlib import Path
import json,hashlib,base64,time
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
p=Path(__file__).resolve().parent;out=p.parent/'native';out.mkdir(exist_ok=True);f=p.parent/'VoxelVale1.html'
h=lambda x:hashlib.sha256(x).hexdigest()
rec={'sha256':h(f.read_bytes()),'runs':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for name,w,ht,touch in [('landscape',844,490,False),('portrait',390,700,True)]:
  ctx=b.new_context(viewport={'width':w,'height':ht},device_scale_factor=1,has_touch=touch,offline=True)
  page=ctx.new_page();r={'name':name,'frames':{},'states':{},'errors':[],'network':[]};rec['runs'].append(r)
  page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda e:r['errors'].append(e.text) if e.type=='error' else None);page.on('request',lambda req:r['network'].append(req.url) if req.url.startswith(('http:','https:')) else None)
  try:
   start=time.monotonic();page.goto(f.as_uri(),wait_until='domcontentloaded');page.wait_for_function("document.body.dataset.ready==='1' || document.body.dataset.error",timeout=45000);assert page.evaluate("document.body.dataset.ready")== '1', page.evaluate("document.body.dataset.error");r['cold_seconds']=time.monotonic()-start
   def press(s):
    if touch:page.locator(s).tap()
    else:page.locator(s).click()
   def snap(k):
    page.evaluate("window.__META.freeze(0)");s=page.evaluate("window.__META.state()");assert s['gl']==0 and not r['errors'] and not r['network'],s
    z=base64.b64decode(page.evaluate("window.__META.snapshot().split(',')[1]"));(out/f'{name}-{k}.png').write_bytes(z);r['frames'][k]=h(z);r['states'][k]=s
    a=np.array(Image.open(out/f'{name}-{k}.png').convert('RGB'));assert np.unique(a.reshape(-1,3),axis=0).shape[0]>1000
    print(name,k,s,flush=True)
    return a,s
   a,s=snap('overview');assert s['triangles']==24700
   press('#cave');snap('cave');press('#terrace');a,s=snap('terrace')
   press('#edit');c,s=snap('edit');assert s['triangles']==24932 and len(s['changed'])==12 and np.count_nonzero(np.any(a!=c,axis=2))>30
   press('#undo');d,s=snap('undo');assert s['triangles']==24700 and np.array_equal(a,d)
   press('#wire');snap('wire');press('#wire');e,s=snap('restored');assert np.array_equal(a,e)
   press('#overview');snap('overview-return');r['status']='PASS_SCOPED'
  except Exception as e:r['status']='HOLD';r['fatal']=repr(e);print(name,'HOLD',e,r['errors'],flush=True)
  ctx.close();(out/'receipt.json').write_text(json.dumps(rec,indent=2))
 b.close()
assert all(r['status']=='PASS_SCOPED' for r in rec['runs'])
