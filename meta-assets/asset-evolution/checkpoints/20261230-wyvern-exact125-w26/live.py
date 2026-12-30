from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,hashlib
P=Path.cwd();dst=P/'wyvern-w26/candidates';out=P/'wyvern-w26/native';rows=[];sha=lambda b:hashlib.sha256(b).hexdigest()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for f in sorted(dst.glob('*.html')):
  c=b.new_context(offline=True,viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True);p=c.new_page();errors=[];http=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);p.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None)
  t=time.monotonic();p.goto(f.as_uri(),wait_until='commit');p.wait_for_function('()=>{if(document.body.dataset.error)throw Error(document.body.dataset.error);return window.testState?.textureReady&&!document.getElementById("w26-status")}',timeout=120000);ready=time.monotonic()-t
  before=p.evaluate('window.testState.frames');p.wait_for_function('n=>window.testState.frames>n+2',arg=before,timeout=90000);after=p.evaluate('window.testState.frames')
  clips=p.evaluate('window.testState.clips');p.evaluate('testPause()');rows2=[]
  for clip in clips:
   p.evaluate('c=>testPose(c,0,.85,1.75)',clip);a=p.screenshot();p.evaluate('c=>testPose(c,.45,.85,1.75)',clip);z=p.screenshot();rows2.append({'clip':clip,'motion':sha(a)!=sha(z)})
  r={'model':f.name,'ready_s':ready,'live_frames':after-before,'clips':rows2,'errors':errors,'http':http,'gl':p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')};rows.append(r);print(r,flush=True);assert not errors and not http and r['gl']==0 and all(x['motion']for x in rows2);c.close()
 b.close()
(out/'live-receipt.json').write_text(json.dumps(rows,indent=2))
