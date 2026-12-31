"""Supplemental actual landscape (640x360) and missing native decompressor check;
does not alter the pre-registered frozen 30-frame gate or candidate."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib,time
p=Path.cwd();a=p/'../wyvern-w33/Needlewing-W33.html';b=p/'Needlewing-W34.html';h=lambda b:hashlib.sha256(b).hexdigest()
assert h(a.read_bytes())=='2bc8f74d31b28268f859de276c033a1505b95b536438892515980c3cb64b359b' and h(b.read_bytes())=='ee84efa46ad3e6df5f7e019d811c7b8aa5c101e3f8fd703e56a2ef5ff66dbb55'
r={'views':{},'missingNativeDecompressor':{},'unchangedPriorFallback':'W30 exact separately retained; no internal alternative decompressor route is claimed'}
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path='/workspace/scratch/c1b46f14ca9b/recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name,file in [('source',a),('candidate',b)]:
  c=browser.new_context(offline=True,viewport={'width':640,'height':360},device_scale_factor=1);t=c.new_page();errors=[];http=[];t.on('pageerror',lambda e:errors.append(str(e)));t.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);t.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None);start=time.monotonic();t.goto(file.resolve().as_uri()+'#qa',wait_until='commit');t.wait_for_function('()=>{if(document.body.dataset.error)throw Error(document.body.dataset.error);return window.testState?.textureReady&&!document.getElementById("w26-status")}',timeout=150000);cold=time.monotonic()-start
  frames=[]
  for clip in t.evaluate('window.testState.clips'):
   for phase,yaw in [(0,.85),(.45,2.4)]:
    t.evaluate('([clip,t,v,z])=>testPose(clip,t,v,z)',[clip,phase,yaw,1.55]);png=t.screenshot();gl=t.evaluate('document.querySelector("canvas").getContext("webgl2").getError()');assert gl==0;frames.append({'clip':clip,'phase':phase,'yaw':yaw,'pngSHA':h(png),'gl':gl})
    if name=='candidate' and clip=='QuadWalk_InPlace' and phase==0:(p/'native/landscape-actual.png').write_bytes(png)
  r['views'][name]={'cold_s':cold,'frames':frames,'errors':errors,'http':http,'viewport':[640,360]};assert not errors and not http;c.close()
  c=browser.new_context(offline=True,viewport={'width':390,'height':844});t=c.new_page();t.add_init_script('Object.defineProperty(globalThis,"DecompressionStream",{value:undefined,configurable:true})');t.goto(file.resolve().as_uri(),wait_until='commit');t.wait_for_function('document.getElementById("w26-status")?.textContent.includes("failed to load")',timeout=30000)
  bad=t.evaluate('()=>({visible:document.getElementById("w26-status").textContent,error:document.body.dataset.error,frames:window.testState?.frames||0,canvas:document.querySelectorAll("canvas").length})');assert not bad['frames'] and not bad['canvas'] and 'DecompressionStream' in bad['error'];r['missingNativeDecompressor'][name]=bad;c.close()
 browser.close()
assert r['views']['source']['frames']==r['views']['candidate']['frames'];r['landscapeFramesExact']=True;r['sameMissingDSBehavior']=r['missingNativeDecompressor']['source']==r['missingNativeDecompressor']['candidate'];assert r['sameMissingDSBehavior']
(p/'native/landscape-compat.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
