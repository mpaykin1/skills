from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,io,math
from PIL import Image
import numpy as np
P=Path(__file__).parent;R=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,w,h,mobile in [('land',600,420,False),('port',390,700,True)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile);err=[];http=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('console',lambda e:err.append(e.text)if e.type=='error'else None);page.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None)
  page.goto((P/'Tide4.html').as_uri(),wait_until='domcontentloaded',timeout=90000);page.wait_for_function("document.documentElement.dataset.tideBoot==='READY'",timeout=90000)
  page.evaluate("""()=>{let d=__tideline;Object.assign(d.flags,{metaPaused:true,metaFixedTime:42,metaKeepQuality:true,metaDeterministic:true});d.set({autopilot:false,time:19.7,clouds:.38,rain:0,wind:1.2,waveHeight:.34,foam:.14,exposure:1.2});d.settle();d.look(0,6,-4,5.4,1,-23.1);d.metaSparks.manual=true;d.metaSparks.enabled=true;d.metaSparks.reset();d.metaSparks.advance(80);d.metaRipple.manual=true;d.metaRipple.enabled=true;d.metaRipple.reset();d.metaRipple.queueWorld(7,-22,.28,.95,'optics');d.metaRipple.advance(32);d.tick();}""")
  im={}
  for ripple in [False,True]:
   for bloom in [False,True]:
    a=page.evaluate("""([r,b])=>{let d=__tideline;d.metaRipple.enabled=r;d.hdrMode(true,b,.8);d.hdrReflect(true);d.hdrRefraction(true);d.tick();return d.metaPNG()}""",[ripple,bloom]);raw=base64.b64decode(a.split(',')[1]);(P/'native'/f'{mode}-night-r{int(ripple)}-b{int(bloom)}.png').write_bytes(raw);im[ripple,bloom]=np.array(Image.open(io.BytesIO(raw)).convert('RGB'),dtype=np.int16)
  diff=(im[True,True]-im[False,True])-(im[True,False]-im[False,False]);r={'mode':mode,'ripple_bloom_interaction':int((abs(diff).max(2)>=3).sum()),'ripple_visible':int((abs(im[True,True]-im[False,True]).max(2)>=3).sum()),'spark_ticks':page.evaluate('__tideline.metaSparks.state().ticks')}
  page.evaluate("""()=>{let d=__tideline;d.metaRipple.enabled=true;d.metaRipple.manual=true;d.metaRipple.reset();d.flags.metaDeterministic=false;d.set({autopilot:false});d.look(15,12,14,-8,0,-15);document.getElementById('panel').classList.add('collapsed');}""")
  before=page.evaluate("__tideline.metaState().camera")
  if mobile:
   page.wait_for_function("document.elementFromPoint(75,300).tagName==='CANVAS'");cd=page.context.new_cdp_session(page)
   cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':75,'y':300,'id':0}]});cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':140,'y':325,'id':0}]});cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:
   page.mouse.move(80,210);page.mouse.down();page.mouse.move(150,230,steps=5);page.mouse.up()
  after=page.evaluate("()=>{__tideline.tick();return {camera:__tideline.metaState().camera,gl:__tideline.metaState().gl,pending:__tideline.metaRipple.state().pending,png:__tideline.metaPNG()}}")
  (P/'native'/f'{mode}-drag.png').write_bytes(base64.b64decode(after.pop('png').split(',')[1]));r['camera_motion']=math.dist(before,after['camera']);r['drag_no_ripple']=after['pending']==0;r['gl']=after['gl'];r['errors']=err;r['http']=http;assert r['camera_motion']>.1 and r['drag_no_ripple'] and not err and not http and r['gl']==0;r['status']='PASS_SCOPED';R.append(r);print(r,flush=True);(P/'optics-input-receipt.json').write_text(json.dumps(R,indent=2));page.close()
 b.close()
