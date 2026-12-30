from pathlib import Path as P
from playwright.sync_api import sync_playwright
from PIL import Image
import json,hashlib,base64,io,time,os,numpy as np
p=P.cwd();pre=json.load(open('preregister.json'));cpu=json.load(open('cpu-receipt.json'));out=p/'native';out.mkdir(exist_ok=True);R={'prereg':pre,'status':'RUNNING','runs':[]}
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'AstroReef3.html').read_bytes())==pre['candidateSHA'] and sha((p/'cpu-receipt.json').read_bytes())==pre['cpuReceiptSHA']
expected={(x['variant'],x['seed'],x['lod']):x for x in cpu['rows']}
def save(): (out/'receipt.json').write_text(json.dumps(R,indent=2))
def check(s,v,seed,l):
 x=expected[(v,seed,l)];fields={'seed':seed,'variant':v,'lod':l,'sourceTriangles':12516,'sourceMeshes':6,'sourceSeatSamples':97,'sourceLimbs':x['sourceLimbs'],'heads':x['sourceHeads'],'triangles':x['stats']['triangles'],'closedParts':x['stats']['closedParts'],'bodyTriangles':x['bodyTriangles'],'vertices':x['stats']['vertices'],'gl':0}
 assert all(s[k]==z for k,z in fields.items()),(s,fields)
 # Runtime indexed attribute packing must be lossless; uint16 when possible, uint32 otherwise.
 expect=x['gpuBytes']-(2*x['stats']['triangles']*3 if x['stats']['vertices']<=65535 else 0)
 assert s['gpuBytes']==expect and s['indexBytes']==(2 if x['stats']['vertices']<=65535 else 4),(s['gpuBytes'],expect)
def png(z):return base64.b64decode(z.split(',')[1])
def capture(tab,v,s,l,t):
 q=tab.evaluate('([v,s,l,t])=>{let q=__astro.sample(v,s,l,t);return{state:q,png:document.querySelector("canvas").toDataURL()}}',[v,s,l,t]);check(q['state'],v,s,l);b=png(q['png']);a=np.array(Image.open(io.BytesIO(b)).convert('RGB'));assert np.std(a)>7,('blank',q['state']);return q['state'],b,a
BROWSER=os.environ['CHROME_BIN']
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=BROWSER,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh in pre['orientationSizes'].items():
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=mode=='portrait');q={'mode':mode,'errors':[],'http':[],'states':[],'motion':[]};R['runs'].append(q);save()
  tab=c.new_page();tab.on('pageerror',lambda e:q['errors'].append(str(e)));tab.on('console',lambda e:q['errors'].append(e.text)if e.type=='error'else None);tab.on('request',lambda e:q['http'].append(e.url)if e.url.startswith(('http:','https:'))else None)
  try:
   t=time.monotonic();tab.goto((p/'AstroReef3.html').as_uri(),wait_until='commit',timeout=120000);tab.wait_for_function('()=>{if(window.__multiFailure)throw Error(window.__multiFailure);return document.documentElement.dataset.boot==="READY"&&window.__astro&&window.__frames>0}',timeout=120000);q['coldSeconds']=time.monotonic()-t
   q['sourceSHANative']=sha(base64.b64decode(tab.evaluate('window.__REEF_OWNER_GLB')));assert q['sourceSHANative']==pre['sourceSHA']
   for v,s,l in pre['states'][mode]:
    state,img,_=capture(tab,v,s,l,.65);q['states'].append({'variant':v,'seed':s,'lod':l,'state':state,'canvasSHA':sha(img)});(out/f'{mode}-v{v}-s{s}-l{l}.png').write_bytes(img);save();print(mode,v,s,l,state['triangles'],state['gpuBytes'],flush=True)
   for v in [0,1]:
    # Fixed camera, only the actual deforming coral remains. No particles, substrate or moving caustic.
    tab.evaluate('__astro.camera(.28,.28,2.75)');tab.evaluate('__astro.isolate(true)')
    st,p0,a=capture(tab,v,17,1,0);_,p1,z=capture(tab,v,17,1,1.2);_,pr,rr=capture(tab,v,17,1,0)
    d=np.max(np.abs(a.astype('i2')-z.astype('i2')),2);diff=int((d>=3).sum());assert diff>=100 and p0==pr and np.array_equal(a,rr),(diff,p0==pr)
    for nm,data in [('t0',p0),('t12',p1),('return',pr)]: (out/f'{mode}-isolated-v{v}-{nm}.png').write_bytes(data)
    q['motion'].append({'variant':v,'changedRGB3':diff,'exactReturnPNG':p0==pr,'states':[sha(p0),sha(p1),sha(pr)]});save();print(mode,'motion',v,diff,flush=True)
   tab.evaluate('__astro.isolate(false)')
   tab.evaluate('__astro.sample(0,17,1,0)');tab.locator('[data-variant="1"]').click();tab.wait_for_function('()=>!__astro.snapshot().building&&__astro.snapshot().variant===1',timeout=60000);check(tab.evaluate('__astro.snapshot()'),1,17,1)
   tab.locator('#seed').click();tab.wait_for_function('()=>!__astro.snapshot().building&&__astro.snapshot().seed===27',timeout=60000);check(tab.evaluate('__astro.snapshot()'),1,27,1)
   tab.locator('[data-lod="2"]').click();tab.wait_for_function('()=>!__astro.snapshot().building&&__astro.snapshot().lod===2',timeout=60000);check(tab.evaluate('__astro.snapshot()'),1,27,2)
   st=tab.evaluate('__astro.snapshot()');tab.locator('#pulse').click();tab.wait_for_function('t=>__astro.snapshot().clock>t+.5',arg=st['clock'],timeout=5000)
   st=tab.evaluate('__astro.snapshot()')
   if mode=='landscape':
    tab.mouse.move(wh[0]*.5,wh[1]*.4);tab.mouse.down();tab.mouse.move(wh[0]*.5+75,wh[1]*.4+10,steps=6);tab.mouse.up();tab.mouse.wheel(0,-135)
   else:
    session=c.new_cdp_session(tab);send=lambda t,pts:session.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i}for i,x,y in pts]})
    send('touchStart',[(0,170,220)]);send('touchMove',[(0,235,240)]);send('touchEnd',[])
    send('touchStart',[(0,150,230),(1,270,230)]);send('touchMove',[(0,117,230),(1,303,230)]);send('touchEnd',[])
   tab.wait_for_function('a=>Math.abs(__astro.snapshot().angle-a[0])>.05&&Math.abs(__astro.snapshot().dist-a[1])>.05',arg=[st['angle'],st['dist']],timeout=5000)
   tab.locator('#reset').click();ss=tab.evaluate('__astro.snapshot()');assert abs(ss['angle']-.28)<1e-8 and abs(ss['dist']-2.75)<1e-8
   tab.locator('#pause').click();tab.wait_for_timeout(180);t1=tab.evaluate('__astro.snapshot().clock');tab.wait_for_timeout(180);t2=tab.evaluate('__astro.snapshot().clock');assert t2>t1
   tab.locator('#pause').click();tab.wait_for_timeout(100);t1=tab.evaluate('__astro.snapshot().clock');tab.wait_for_timeout(180);assert tab.evaluate('__astro.snapshot().clock')==t1
   q['controls']={'variant':True,'seed':True,'LOD':True,'pulse':True,'orbit':True,'zoomOrPinch':True,'reset':True,'pauseResume':True};q['status']='PASS' if not q['errors'] and not q['http'] else 'HOLD_ERRORS'
  except Exception as e:q['status']='HOLD';q['error']=str(e);print(mode,'ERROR',e,flush=True)
  save();c.close()
 # Genuine fallback, corrupt byte and JS-disabled startup.
 n={};c=b.new_context(offline=True,viewport={'width':420,'height':700},has_touch=True);tab=c.new_page();err=[];tab.on('pageerror',lambda e:err.append(str(e)));tab.on('console',lambda e:err.append(e.text)if e.type=='error'else None)
 try:
  t=time.monotonic();tab.goto((p/'AstroReef3.html').as_uri()+'#fallback',wait_until='commit',timeout=60000);tab.wait_for_function('()=>document.documentElement.dataset.boot==="READY"||document.documentElement.dataset.boot==="ERROR"',timeout=120000);state=tab.evaluate('()=>({boot:document.documentElement.dataset.boot,state:window.__astro?.snapshot(),failure:window.__multiFailure||null})');assert state['boot']=='READY' and not state['failure'] and not err;check(state['state'],0,17,1);n['fallback']={'ready':True,'seconds':time.monotonic()-t,'errors':err}
 except Exception as e:n['fallback']={'ready':False,'error':str(e),'errors':err}
 c.close();c=b.new_context(offline=True,viewport={'width':420,'height':700});tab=c.new_page();tab.goto((p/'corrupt.html').as_uri(),wait_until='commit',timeout=60000);tab.wait_for_function('()=>document.documentElement.dataset.boot==="ERROR"',timeout=60000);q=tab.evaluate('()=>({boot:document.documentElement.dataset.boot,ready:!!window.__multiReady,frames:window.__frames||0,error:document.getElementById("error").textContent,visible:document.getElementById("error").style.display==="grid"})');n['corrupt']=q;assert q['boot']=='ERROR' and not q['ready'] and q['frames']==0 and q['visible'];c.close()
 c=b.new_context(offline=True,java_script_enabled=False,viewport={'width':420,'height':700});tab=c.new_page();tab.goto((p/'AstroReef3.html').as_uri(),wait_until='domcontentloaded');n['disabledJS']={'visible':tab.locator('#boot').is_visible(),'text':tab.locator('#boot').inner_text()};assert n['disabledJS']['visible'];c.close();b.close()
 R['negative']=n;R['status']='SCOPED_PASS' if all(q['status']=='PASS' for q in R['runs']) and n['fallback']['ready'] else 'HOLD';save();print(R['status'])
