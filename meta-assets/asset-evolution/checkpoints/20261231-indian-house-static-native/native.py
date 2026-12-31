from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,base64,hashlib,time
p=P.cwd();out=p/'native';out.mkdir(exist_ok=True)
src=p/'IndianHouse.glb';candidate=p/'IndianHouse1.html';pre=json.load(open('preregister.json'));sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(src.read_bytes())==pre['originalSHA'] and sha(candidate.read_bytes())==pre['candidateSHA']
assert sha((p/'IndianHouse1-OuterCorrupt.html').read_bytes())==pre['outerNegativeSHA'] and sha((p/'IndianHouse1-InnerCorrupt.html').read_bytes())==pre['innerNegativeSHA']
b64=base64.b64encode(src.read_bytes()).decode();res={'candidate':pre['candidateSHA'],'cases':[],'status':'RUNNING'}
def save():(out/'receipt.json').write_text(json.dumps(res,indent=2))
def canvas(q):return q.evaluate("document.querySelector('canvas').toDataURL()")
def settle(q):
 q.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def load(c,file,h=''):
 q=c.new_page();errs=[];http=[];q.on('pageerror',lambda e:errs.append(str(e)));q.on('request',lambda r:http.append(r.url) if r.url.startswith(('http:','https:')) else None)
 t=time.monotonic();q.goto(file.resolve().as_uri()+h,wait_until='commit',timeout=60000);q.wait_for_function('()=>document.documentElement.dataset.boot==="READY"||document.documentElement.dataset.boot==="ERROR"',timeout=90000)
 state=q.evaluate('document.documentElement.dataset.boot')
 if state!='READY':raise RuntimeError(q.locator('#error').inner_text())
 settle(q);return q,errs,http,time.monotonic()-t
def verify_credit(q):
 t=q.locator('#credit').inner_text();assert 'Indian House Old' in t and 'bhagathartworks' in t and 'CC BY 4.0' in t
 assert q.locator('#source').get_attribute('href')=='https://sketchfab.com/3d-models/indian-house-old-3beb064c1ae841c5beb556b5aa267036'
 assert q.locator('#author').get_attribute('href')=='https://sketchfab.com/bhagathartworks'
 assert q.get_by_text('Лицензия',exact=True).get_attribute('href')=='https://creativecommons.org/licenses/by/4.0/'
 assert 'Статическая модель' in q.locator('footer').inner_text();return t
with sync_playwright()as w:
 b=w.chromium.launch(executable_path=str(p.parent/'recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 portrait_base=None
 for mode,wh in [('landscape',(640,360)),('portrait',(360,640))]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1,has_touch=mode=='portrait')
  q,errors,http,cold=load(c,candidate);base=canvas(q);shot=q.screenshot();(out/f'{mode}-hero.png').write_bytes(shot)
  records=q.evaluate('async b=>await __assetQA.compare(b)',b64);print('comparison',mode,records,flush=True)
  assert [r['name']for r in records]==pre['views']
  assert all(x['different']==0 and x['max']==0 and x['transformExact'] and x['gl']==0 and x['visibleA']==x['visibleB'] and x['visibleA']>=1000 and x['visibleColorsAtLeast']>=100 and x['sourceCount']==[35565,2] and x['compactCount']==[35565,2] for x in records),records
  assert canvas(q)==base,'compare reset'
  state=q.evaluate('__assetQA.state()');credit=verify_credit(q)
  assert q.evaluate('window.__assetDecodeRoute')=='native-gzip'
  assert q.evaluate('__assetQA.counts().environment')
  if mode=='portrait':
   s=c.new_cdp_session(q)
   touch=lambda kind,pts:s.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i}for i,(x,y)in enumerate(pts)]})
   touch('touchStart',[(120,200)]);touch('touchMove',[(190,240)]);touch('touchEnd',[])
   moved=q.evaluate('__assetQA.state()');assert moved!=state
   touch('touchStart',[(100,220),(210,220)]);touch('touchMove',[(80,220),(240,220)]);touch('touchEnd',[]);pinched=q.evaluate('__assetQA.state()');assert pinched[2]!=moved[2]
  else:
   q.mouse.move(220,110);q.mouse.down();q.mouse.move(285,150,steps=4);q.mouse.up();moved=q.evaluate('__assetQA.state()');assert moved!=state
   q.mouse.wheel(0,-200);q.wait_for_function(f'__assetQA.state()[2]!=={moved[2]}');pinched=q.evaluate('__assetQA.state()')
  q.locator('#reset').click();assert q.evaluate('__assetQA.state()')==state and canvas(q)==base
  q.locator('#near').click();assert q.evaluate('__assetQA.state()')[2]==.57 and canvas(q)!=base;(out/f'{mode}-close.png').write_bytes(q.screenshot())
  q.locator('#far').click();assert q.evaluate('__assetQA.state()')[2]==1.42 and canvas(q)!=base;(out/f'{mode}-far.png').write_bytes(q.screenshot())
  q.locator('#reset').click();assert q.evaluate('__assetQA.state()')==state and canvas(q)==base
  counts=q.evaluate('__assetQA.counts()');assert counts['triangles']==35565 and counts['calls']==2 and not errors and not http,(counts,errors,http)
  if mode=='portrait':portrait_base=base
  res['cases'].append({'mode':mode,'cold':cold,'views':records,'actualInput':{'default':state,'drag':moved,'pinchOrWheel':pinched,'buttons':True},'resetExact':True,'counts':counts,'sourceCredit':credit,'errors':errors,'http':http,'heroPNGSHA':sha(shot)});save();c.close()
 c=b.new_context(offline=True,viewport={'width':360,'height':640},device_scale_factor=1,has_touch=True);q,e,h,t=load(c,candidate,'#fallback')
 assert not e and not h and q.evaluate('window.__assetDecodeRoute')=='fflate' and canvas(q)==portrait_base,'fallback exact portrait'
 res['fallback']={'ready':True,'route':'fflate','seconds':t,'samePortraitCanvas':True,'counts':q.evaluate('__assetQA.counts()'),'gl':q.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')};c.close();save()
 for name,needle in [('OuterCorrupt','повреждён HTML-файл'),('InnerCorrupt','asset CRC integrity')]:
  c=b.new_context(offline=True,viewport={'width':360,'height':640},device_scale_factor=1);q=c.new_page();q.goto((p/f'IndianHouse1-{name}.html').resolve().as_uri(),wait_until='commit');q.wait_for_function('document.documentElement.dataset.boot==="ERROR"',timeout=90000)
  r=q.evaluate('()=>({error:document.querySelector("#error").textContent,visible:document.querySelector("#error").style.display==="grid",frames:window.__assetFrames||0,ready:!!window.__assetReady})')
  assert r['visible'] and not r['ready'] and r['frames']==0 and needle in r['error'],r
  res[name]=r;c.close();save()
 c=b.new_context(offline=True,java_script_enabled=False,viewport={'width':360,'height':640});q=c.new_page();q.goto(candidate.resolve().as_uri());assert q.locator('#boot').is_visible();res['disabledJSVisible']=True;c.close();b.close()
res['status']='SCOPED_PASS';save();print(json.dumps(res,indent=2))
