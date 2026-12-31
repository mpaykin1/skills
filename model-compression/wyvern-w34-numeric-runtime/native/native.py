from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib,time
P=Path.cwd();src=(P/'../wyvern-w33/Needlewing-W33.html').resolve();dst=(P/'Needlewing-W34.html').resolve();out=P/'native';out.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest()
poses=[('Walk_InPlace',0,.85),('Walk_InPlace',.4,.85),('QuadWalk_InPlace',0,.85),('QuadWalk_InPlace',.45,.85),('Walk_RootMotion',.64,2.4),('QuadWalk_RootMotion',.9,3.1)]
views=[(kind,i,clip,t,v,z)for kind,z in [('near',1.55),('far',2.8),('close',1.0),('reverseClose',1.05)]for i,(clip,t,v)in enumerate(poses)]+[('portrait',i,clip,t,v,1.75)for i,(clip,t,v)in enumerate(poses)]
rows={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/workspace/scratch/c1b46f14ca9b/recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for kind,q in [('source',src),('candidate',dst)]:
  c=b.new_context(offline=True,viewport={'width':512,'height':512},device_scale_factor=1,has_touch=True);p=c.new_page();errors=[];http=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);p.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None)
  t=time.monotonic();p.goto(q.as_uri()+'#qa',wait_until='commit');p.wait_for_function('()=>{if(document.body.dataset.error)throw Error(document.body.dataset.error);return window.testState?.textureReady&&!document.getElementById("w26-status")}',timeout=150000);cold=time.monotonic()-t;st=p.evaluate('window.testState')
  x={'sha':sha(q.read_bytes()),'cold_s':cold,'clipNames':st['clips'],'triangles':st['modelTris'],'correctionFields':st['correctionGenerated']['fields'],'PBD':p.evaluate('window.__w28PBDProof||null'),'W33Vessel':p.evaluate('window.__w33VesselProof||null'),'W34Runtime':p.evaluate('window.__w34RuntimeProof||null'),'frames':[],'errors':errors,'http':http,'gl':[]};rows[kind]=x
  for view,i,clip,t,v,z in views:
   if view=='portrait' and i==0:p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(110)
   p.evaluate('([clip,t,v,z])=>testPose(clip,t,v,z)',[clip,t,v+(3.141592653589793 if view=='reverseClose'else 0),z])
   png=p.screenshot(timeout=90000);x['frames'].append([view,i,clip,sha(png)]);err=p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()');x['gl'].append(err);assert err==0
   if view in ['close','portrait'] and i in [2,4]:(out/f'{kind}-{view}-{i}.png').write_bytes(png)
  if kind=='candidate':
   assert x['W34Runtime']=={'originalBytes':1573877,'transformedSegments':7,'lexemes':9360,'rawCRC':2820750270}
   assert x['W33Vessel']['count']==10839 and x['W33Vessel']['fix']==15 and x['W33Vessel']['recordsCRC']==4259044005 and x['W33Vessel']['rawWV19CRC']==3399469763
   cdp=c.new_cdp_session(p);before=p.evaluate('testInspectState()');cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':120,'y':420,'id':1}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':245,'y':390,'id':1}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});orbit=p.evaluate('()=>{testRender();return testInspectState()}')
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':140,'y':440,'id':1},{'x':250,'y':440,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':130,'y':440,'id':1},{'x':260,'y':440,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':95,'y':440,'id':1},{'x':295,'y':440,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});close=p.evaluate('()=>{testRender();return testInspectState()}');x['touch']={'orbit':orbit['theta']!=before['theta'],'pinch':close['zoom']<orbit['zoom']};assert all(x['touch'].values())
  assert not errors and not http;c.close();(out/'receipt.json').write_text(json.dumps(rows,indent=2));print(kind,cold,x['triangles'],len(x['frames']),flush=True)
 b.close()
 a=rows['source'];v=rows['candidate'];rows['exact']={'frames':a['frames']==v['frames'],'clipNames':a['clipNames']==v['clipNames'],'triangles':a['triangles']==v['triangles'],'fields':a['correctionFields']==v['correctionFields'],'actualW33Vessel':a['W33Vessel']==v['W33Vessel'],'actualPBD':{k:x for k,x in a['PBD'].items()if k not in ('elapsedMS','metrics')}=={k:x for k,x in v['PBD'].items()if k not in ('elapsedMS','metrics')} and [{k:x for k,x in m.items()if k!='ms'}for m in a['PBD']['metrics']]==[{k:x for k,x in m.items()if k!='ms'}for m in v['PBD']['metrics']]};assert all(rows['exact'].values());(out/'receipt.json').write_text(json.dumps(rows,indent=2));print(rows['exact'],flush=True)
