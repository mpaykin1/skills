from pathlib import Path
from playwright.sync_api import sync_playwright
import time,json,hashlib
P=Path.cwd();out=P/'native';f=P/'Needlewing-W34.html';sha=lambda x:hashlib.sha256(x).hexdigest()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/workspace/scratch/c1b46f14ca9b/recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True);p=c.new_page();errors=[];http=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);p.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None)
 t=time.monotonic();p.goto(f.as_uri(),wait_until='commit');p.wait_for_function('()=>{if(document.body.dataset.error)throw Error(document.body.dataset.error);return window.testState?.textureReady&&!document.getElementById("w26-status")}',timeout=150000);ready=time.monotonic()-t;before=p.evaluate('window.testState.frames');p.wait_for_function('n=>window.testState.frames>n+2',arg=before,timeout=90000);after=p.evaluate('window.testState.frames');clips=p.evaluate('window.testState.clips');p.evaluate('testPause()');rows=[]
 for clip in clips:
  p.evaluate('c=>testPose(c,0,.85,1.75)',clip);a=p.screenshot();p.evaluate('c=>testPose(c,.45,.85,1.75)',clip);z=p.screenshot();rows.append({'clip':clip,'motion':sha(a)!=sha(z)})
 r={'ready_s':ready,'live_frames':after-before,'clips':rows,'errors':errors,'http':http,'gl':p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')};assert not errors and not http and r['gl']==0 and all(x['motion']for x in rows);c.close()
 p0=f;bb=bytearray(p0.read_bytes());tag=b'<script id="w26-data" type="application/octet-stream">';i=bb.index(tag)+len(tag);bb[i]=1 if bb[i]!=1 else 2;bad=out/'corrupt.html';bad.write_bytes(bb);c=b.new_context(offline=True,viewport={'width':390,'height':844});p=c.new_page();p.goto(bad.as_uri(),wait_until='commit');p.wait_for_function('document.querySelector("#w26-status")?.textContent.includes("failed")',timeout=15000);neg=p.evaluate('()=>({message:document.querySelector("#w26-status").textContent,ready:!!window.testState?.textureReady,frames:window.testState?.frames||0})');assert not neg['ready'] and neg['frames']==0;c.close();b.close();r['negative']=neg
 (out/'live-receipt.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
