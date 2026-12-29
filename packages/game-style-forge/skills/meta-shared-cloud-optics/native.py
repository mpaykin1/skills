from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import numpy as np, json, time, base64, hashlib, io
P=Path(__file__).resolve().parent
OUT=P/"native";OUT.mkdir(exist_ok=True)
results=[]
for label,(w,h),mobile in [("landscape",(480,320),False),("portrait",(320,480),True)]:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path="/tmp/astra-veil-qa/browser/chromium",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  page=b.new_page(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
  errors=[];network=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
  page.on("request",lambda req:network.append(req.url) if req.url.startswith(("http://","https://")) else None)
  page.goto((P/"META-Tide-Optics-R1.html").as_uri(),timeout=120000,wait_until="domcontentloaded")
  page.wait_for_function("window.__tideline && document.getElementById('loading').classList.contains('done')",timeout=120000)
  page.evaluate("""()=>{let d=__tideline;Object.assign(d.flags,{metaPaused:true,metaFixedTime:42,metaKeepQuality:true,metaDeterministic:true});d.set({autopilot:false,time:15.5,clouds:.78,rain:0,wind:2.6,waveHeight:.72,foam:.42,exposure:1.05});d.settle();d.look(35,16,35,-11,1,-20)}""")
  # pause after physical program startup. Every capture rerenders both real mirror and refraction.
  frames={}
  def cap(name,shadow=True,sky=True,t=42,cover=.78,scope=None):
   data=page.evaluate("""([shadow,sky,t,cover,scope])=>{const d=__tideline;d.flags.metaFixedTime=t;d.set({clouds:cover});d.settle();d.metaMode(shadow,sky);if(scope)d.metaScope(...scope);const start=performance.now();d.tick();const png=d.metaPNG(),state=d.metaState();return {png,state,frameMS:performance.now()-start};}""",[shadow,sky,t,cover,scope])
   px=base64.b64decode(data["png"].split(",")[1]);(OUT/(label+"-"+name+".png")).write_bytes(px)
   frames[name]={"sha256":hashlib.sha256(px).hexdigest(),"state":data["state"],"frameMS":data["frameMS"]}
   return np.asarray(Image.open(io.BytesIO(px)).convert("RGB")).astype(np.int16)
  off=cap("off",False);on=cap("on");atlas=np.array(page.evaluate("()=>__tideline.metaAtlas()"),dtype=np.uint8).reshape(128,128,4)[:,:,0]
  Image.fromarray(atlas,"L").save(OUT/(label+"-atlas.png"))
  water=cap("water-only",scope=[True,False,False]);floor=cap("floor-only",scope=[False,True,False]);pbr=cap("pbr-only",scope=[False,False,True]);on2=cap("reon")
  off2=cap("off-return",False)
  clear=cap("clear",True,True,42,0)
  clear_atlas=np.array(page.evaluate("()=>__tideline.metaAtlas()"),dtype=np.uint8).reshape(128,128,4)[:,:,0]
  moved=cap("moved-time",True,True,52,.78)
  moved_atlas=np.array(page.evaluate("()=>__tideline.metaAtlas()"),dtype=np.uint8).reshape(128,128,4)[:,:,0]
  delta=np.max(abs(on-off),axis=2)
  # actual pointer orbit on the live donor; the scene is rendered after real input
  page.evaluate("()=>{__tideline.flags.metaDeterministic=false;__tideline.set({autopilot:false});__tideline.look(15,12,14,-8,0,-15);}")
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
  page.evaluate("()=>__tideline.tick()")
  after=page.evaluate("()=>__tideline.metaState().camera")
  inputMotion=float(np.linalg.norm(np.asarray(before)-np.asarray(after)))
  data=page.evaluate("()=>__tideline.metaPNG()");(OUT/(label+"-real-input.png")).write_bytes(base64.b64decode(data.split(",")[1]))
  scoped={k:int((np.max(abs(v-off),axis=2)>=3).sum()) for k,v in [("water",water),("floor",floor),("pbr",pbr)]}
  result={"orientation":label,"frames":frames,"changed":int((delta>0).sum()),"significant":int((delta>=3).sum()),"maxDelta":int(delta.max()),"offExact":bool(np.array_equal(off,off2)),"onExact":bool(np.array_equal(on,on2)),"atlasMin":int(atlas.min()),"atlasMax":int(atlas.max()),"atlasStd":float(atlas.std()),"clearAtlasMin":int(clear_atlas.min()),"errors":errors,"network":network,"scopeSignificant":scoped,"skyTopChanged":int((delta[:max(1,delta.shape[0]//12)]>0).sum()),"atlasMovedPixels":int((atlas!=moved_atlas).sum()),"inputMotion":inputMotion}
  print(json.dumps(result),flush=True);results.append(result);b.close()
(OUT/"receipt.json").write_text(json.dumps(results,indent=2))
