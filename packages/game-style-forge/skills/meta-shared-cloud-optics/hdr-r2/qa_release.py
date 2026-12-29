from playwright.sync_api import sync_playwright
from pathlib import Path
import hashlib,json,base64,math,io
from PIL import Image
import numpy as np
P=Path(__file__).resolve().parent;O=P/'native';path=P/'Tide3.html'
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/astra-veil-qa/browser/chromium",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 for orientation,(w,h),mobile in [('land',(480,320),False),('port',(320,480),True)]:
  page=b.new_page(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
  errors=[];network=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
  page.on("request",lambda req:network.append(req.url) if req.url.startswith(("http://","https://")) else None)
  page.goto(path.as_uri(),timeout=90000,wait_until="domcontentloaded")
  page.wait_for_function("['READY','ERROR'].includes(document.documentElement.dataset.tideBoot)",timeout=45000)
  assert page.evaluate("document.documentElement.dataset.tideBoot")=="READY"
  payload=page.evaluate("()=>[...document.head.querySelectorAll('script')].sort((a,b)=>b.textContent.length-a.textContent.length)[0].textContent")
  hsh=hashlib.sha256(payload.encode()).hexdigest()
  assert hsh==hashlib.sha256((P/'source/tideline.bundle.js').read_bytes()).hexdigest(),hsh
  page.evaluate("""()=>{let d=__tideline;Object.assign(d.flags,{metaPaused:true,metaFixedTime:42,metaKeepQuality:true,metaDeterministic:true});d.set({autopilot:false,time:19.7,clouds:.38,rain:0,wind:1.2,waveHeight:.34,foam:.14,exposure:1.2});d.settle();d.look(1,5,-11,9,2.2,-30)}""")
  # two factors: same lighting, same scene, only shader mirror texture binding and Bloom toggled
  imgs={}
  for reflect in (False,True):
   for bloom in (False,True):
    st=page.evaluate("""([reflect,bloom])=>{const d=__tideline;d.hdrReflect(reflect);d.hdrMode(true,bloom,0);d.tick();return {png:d.metaPNG(),gl:d.metaState().gl}}""",[reflect,bloom])
    png=base64.b64decode(st['png'].split(',')[1]);(O/f'{orientation}-rf{int(reflect)}-bl{int(bloom)}.png').write_bytes(png)
    imgs[reflect,bloom]=np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype('int16')
    assert st['gl']==0
  dep=(imgs[True,True]-imgs[True,False])-(imgs[False,True]-imgs[False,False])
  sig=np.max(abs(dep),axis=2);interaction=int((sig>=3).sum())
  # restore original reflection and real gameplay input, not scripted camera delta
  page.evaluate("()=>{const d=__tideline;d.hdrReflect(true);d.hdrMode(true,true,.8);d.flags.metaDeterministic=false;d.set({autopilot:false});d.look(15,12,14,-8,0,-15);}")
  before=page.evaluate("()=>__tideline.metaState().camera")
  if mobile:
   if page.locator("#collapse").get_attribute("aria-expanded")=="true":page.locator("#collapse").tap()
   page.wait_for_function("document.elementFromPoint(75,260).tagName==='CANVAS'")
   c=page.context.new_cdp_session(page)
   c.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":75,"y":260}]})
   c.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":130,"y":275}]})
   c.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
  else:
   page.mouse.move(80,210);page.mouse.down();page.mouse.move(150,230,steps=5);page.mouse.up()
  state=page.evaluate("()=>{__tideline.tick();return {camera:__tideline.metaState().camera,gl:__tideline.metaState().gl,png:__tideline.metaPNG(),hdr:__tideline.hdrState()}}")
  dist=math.dist(before,state['camera']);assert dist>0.1 and not errors and not network and state['gl']==0
  (O/f'{orientation}-real-input.png').write_bytes(base64.b64decode(state.pop('png').split(',')[1]))
  results.append({"orientation":orientation,"boot":"READY","payload_sha256":hsh,"interaction_significant":interaction,"interaction_max":int(sig.max()),"camera_motion":dist,"state":state,"errors":errors,"network":network})
  page.close();print(results[-1],flush=True)
 page=b.new_page(viewport={"width":320,"height":480},java_script_enabled=False)
 page.goto(path.as_uri(),wait_until="domcontentloaded");assert page.locator("#loading").is_visible()
 page.screenshot(path=str(O/"static-first-paint.png"));results.append({"case":"javascript_disabled","loading_visible":True});page.close()
 src=path.read_text();mark='var packed="';i=src.index(mark)+len(mark);src=src[:i]+('A' if src[i]!='A' else 'B')+src[i+1:]
 bad=P/"corrupt-test.html";bad.write_text(src)
 page=b.new_page(viewport={"width":320,"height":480});page.goto(bad.as_uri(),wait_until="domcontentloaded");page.wait_for_function("document.documentElement.dataset.tideBoot==='ERROR'",timeout=15000)
 assert page.locator("#error").is_visible()
 results.append({"case":"corrupt_payload","visible_error":page.locator("#error p").inner_text(),"blocked":True});page.close();b.close()
(O/"release-receipt.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
print(json.dumps(results,ensure_ascii=False))
