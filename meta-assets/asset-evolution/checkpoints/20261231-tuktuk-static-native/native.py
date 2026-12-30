from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,base64,hashlib,time,re
p=P.cwd();out=p/'native';out.mkdir(exist_ok=True)
src=p.parent/'astra-intake-20261230-2100/TukTuk.glb';candidate=p/'TukTuk1.html';pre=json.load(open('preregister.json'));sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(src.read_bytes())==pre['originalSHA'] and sha(candidate.read_bytes())==pre['candidateSHA']
b64=base64.b64encode(src.read_bytes()).decode();result={'candidate':pre['candidateSHA'],'cases':[],'status':'RUNNING'}
def save(): (out/'receipt.json').write_text(json.dumps(result,indent=2))
def load(c,file,h=''):
 q=c.new_page();errors=[];http=[];q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda r:http.append(r.url) if r.url.startswith(('http:','https:')) else None);t=time.monotonic();q.goto(file.resolve().as_uri()+h,wait_until='commit',timeout=60000);q.wait_for_function('()=>window.__assetReady && document.documentElement.dataset.boot==="READY"',timeout=90000);return q,errors,http,time.monotonic()-t
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh in [('landscape',(640,360)),('portrait',(360,640))]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=mode=='portrait');q,errors,http,cold=load(c,candidate)
  base=q.screenshot();canvasBase=q.evaluate("document.querySelector('canvas').toDataURL()");r=q.evaluate('async b=>await __assetQA.compare(b)',b64);assert all(x['different']==0 and x['max']==0 and x['transformExact'] and x['gl']==0 for x in r),r
  assert q.evaluate("document.querySelector('canvas').toDataURL()")==canvasBase
  state=q.evaluate('__assetQA.state()');credit=q.locator('#credit').inner_text();assert 'bhagathartworks' in credit and 'CC BY 4.0' in credit
  # Trusted input pointer drag; touch path uses low-level browser touch with real event dispatch.
  if mode=='portrait':
   s=c.new_cdp_session(q)
   touch=lambda kind,pts:s.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
   touch('touchStart',[(120,200)]);touch('touchMove',[(190,240)]);touch('touchEnd',[])
   after=q.evaluate('__assetQA.state()');assert after!=state
   touch('touchStart',[(100,220),(210,220)]);touch('touchMove',[(80,220),(240,220)]);touch('touchEnd',[]);assert q.evaluate('__assetQA.state()')[2]!=after[2]
  else:
   q.mouse.move(200,100);q.mouse.down();q.mouse.move(260,160,steps=4);q.mouse.up();assert q.evaluate('__assetQA.state()')!=state
  q.locator('#reset').click();assert q.evaluate('__assetQA.state()')==state and q.evaluate("document.querySelector('canvas').toDataURL()")==canvasBase
  (out/f'{mode}.png').write_bytes(base);counts=q.evaluate('__assetQA.counts()');print('predeclared_count',mode,counts,errors,http,flush=True);assert counts['triangles']==16256 and counts['calls']==2 and not errors and not http
  result['cases'].append({'mode':mode,'cold':cold,'views':r,'resetExact':True,'counts':counts,'credit':credit,'errors':errors,'http':http,'pngSHA':sha(base)});save();c.close()
 c=b.new_context(offline=True,viewport={'width':360,'height':640},has_touch=True);q,e,h,t=load(c,candidate,'#fallback');assert not e and not h;result['fallback']={'ready':True,'seconds':t,'counts':q.evaluate('__assetQA.counts()'),'gl':q.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')};c.close()
 raw=candidate.read_bytes();m=re.search(rb'const packed="([^"]+)";',raw);assert m;z=m.start(1)+20;bad=bytearray(raw);bad[z]=33 if bad[z]!=33 else 34;bad[z]=35 if bad[z]==34 else bad[z];(p/'TukTuk1-Corrupt.html').write_bytes(bad)
 c=b.new_context(offline=True,viewport={'width':360,'height':640});q=c.new_page();q.goto((p/'TukTuk1-Corrupt.html').resolve().as_uri(),wait_until='commit');q.wait_for_function('document.documentElement.dataset.boot==="ERROR"',timeout=30000);r=q.evaluate('()=>({error:document.querySelector("#error").textContent,visible:document.querySelector("#error").style.display==="grid",frames:window.__assetFrames||0,ready:!!window.__assetReady})');assert r['visible'] and not r['ready'] and r['frames']==0;result['corrupt']=r;c.close()
 c=b.new_context(offline=True,java_script_enabled=False,viewport={'width':360,'height':640});q=c.new_page();q.goto(candidate.resolve().as_uri());assert q.locator('#boot').is_visible();result['disabledJSVisible']=True;c.close();b.close()
result['status']='SCOPED_PASS';save();print(json.dumps(result,indent=2))
