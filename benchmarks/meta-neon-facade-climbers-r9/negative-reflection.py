from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import json,numpy as np,base64,io,math,time
P=Path.cwd();meta=json.load(open('build.json'));data=(P/'NeonCityR9.html').read_bytes();old=f"crc32(p)!=={meta['raw_crc']}".encode();assert data.count(old)==1;fail=P/'CorruptR9.html';fail.write_bytes(data.replace(old,f"crc32(p)!=={meta['raw_crc']^1}".encode(),1));r={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':540,'height':960});p=c.new_page();p.goto(fail.as_uri(),wait_until='commit');p.wait_for_selector('#boot',state='attached',timeout=15000);p.wait_for_function('()=>!!window.__cityFailure&&document.querySelector("#error").style.display==="grid"',timeout=60000)
 r['negative']=p.evaluate('()=>({reason:__cityFailure,display:document.querySelector("#error").style.display,ready:!!window.__metaBootReady,frames:window.__cityFrames||0})');assert 'sourcepack integrity'in r['negative']['reason'] and not r['negative']['ready'] and not r['negative']['frames'];c.close()
 c=b.new_context(offline=True,viewport={'width':960,'height':600});p=c.new_page();err=[];http=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('request',lambda q:http.append(q.url) if q.url.startswith(('http:','https:')) else None);p.goto((P/'NeonCityR9.html').as_uri(),wait_until='commit');p.wait_for_function('()=>window.__metaBootReady&&window.__cityFrames>1',timeout=180000)
 ps=p.evaluate('__cityQA.climberStats');r['reflection']=[]
 for i in [None,1,2]:
  if i is None:cam=[[0,6,-4],.12,.03,45]
  else:
   q=next(x for x in ps if x['i']==i);n=q['normal'];cam=[q['origin'],.04,math.atan2(n[0],-n[2]),4.0]
  def shot(ref):
   f=p.evaluate('__cityFrames');p.evaluate('([ref,cam])=>{let q=__cityQA;q.pause(true);q.setCamera(...cam);q.seek(4);q.setClimbers(true);q.setClimberWind(true);q.setClimberReflection(ref);q.setClimberLight(true);q.setBloom(true);q.setEffects(true,true,true);q.step()}',[ref,cam]);p.wait_for_function('f=>__cityFrames>f',arg=f);z=p.evaluate('__cityQA.sparkMirrorRead()');a=np.asarray(z['pixels'],np.int16).reshape(z['h'],z['w'],4);px=base64.b64decode(p.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]'));screen=np.array(Image.open(io.BytesIO(px)).convert('RGB')).astype(np.int16);return a,screen,p.evaluate('__climberDraw.reflection')
  a,sa,draw=shot(True);z,sz,_=shot(False);r['reflection'].append({'camera':i,'mirror_draw':draw,'mirror_pixels3':int((abs(a-z).max(2)>=3).sum()),'final_pixels3':int((abs(sa-sz).max(2)>=3).sum())})
 r['errors']=err;r['http']=http;r['gl']=p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()');b.close();assert not err and not http and r['gl']==0
(P/'negative-reflection-receipt.json').write_text(json.dumps(r,indent=2));print(r,flush=True);fail.unlink()
