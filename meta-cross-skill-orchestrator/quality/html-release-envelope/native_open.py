from playwright.sync_api import sync_playwright
from pathlib import Path
import hashlib,json,base64
P=Path(__file__).resolve().parent
path=P/"Tide2.html"
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/astra-veil-qa/browser/chromium",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 for orientation,(w,h),mobile in [('landscape',(480,320),False),('portrait',(320,480),True)]:
  page=b.new_page(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
  errors=[];network=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
  page.on("request",lambda req:network.append(req.url) if req.url.startswith(("http://","https://")) else None)
  page.goto(path.as_uri(),timeout=90000,wait_until="domcontentloaded")
  page.wait_for_function("['READY','ERROR'].includes(document.documentElement.dataset.tideBoot)",timeout=45000)
  state=page.evaluate("()=>({boot:document.documentElement.dataset.tideBoot,detail:document.querySelector('#error p').textContent,canvas:!!document.querySelector('#stage canvas'),runtime:!!window.__tideline})")
  assert state["boot"]=="READY",state
  payload=page.evaluate("()=>[...document.head.querySelectorAll('script')].sort((a,b)=>b.textContent.length-a.textContent.length)[0].textContent")
  h=hashlib.sha256(payload.encode()).hexdigest();assert h=="cd9001b114ce84ba97737a0ae8f13e5167f95a79a0daa5ee3df712b0c30b5d35",h
  def cap(t):
   u=page.evaluate("""t=>{let d=__tideline;Object.assign(d.flags,{metaPaused:true,metaFixedTime:t,metaKeepQuality:true,metaDeterministic:true});d.set({autopilot:false});d.settle();d.tick();return {png:d.metaPNG(),gl:d.metaState().gl,time:d.metaState().waterTime}}""",t)
   raw=base64.b64decode(u['png'].split(',')[1]);(P/f'{orientation}-{t}.png').write_bytes(raw)
   return {"hash":hashlib.sha256(raw).hexdigest(),"gl":u["gl"],"time":u["time"]}
  c1=cap(42);c2=cap(43);assert c1["hash"]!=c2["hash"] and c1["gl"]==c2["gl"]==0 and not errors and not network
  results.append({"orientation":orientation,"state":state,"payload_sha256":h,"frame1":c1,"frame2":c2,"errors":errors,"network":network})
  page.close()
 # HTML opened even when scripts blocked
 page=b.new_page(viewport={"width":320,"height":480},java_script_enabled=False)
 page.goto(path.as_uri(),wait_until="domcontentloaded");assert page.locator("#loading").is_visible()
 page.screenshot(path=str(P/"static-first-paint.png"));results.append({"case":"javascript_disabled","loading_visible":True});page.close()
 # corrupted packed bytes - fail before render.
 src=path.read_text();mark='var packed="';i=src.index(mark)+len(mark);src=src[:i]+('A' if src[i]!='A' else 'B')+src[i+1:]
 bad=P/"corrupt-test.html";bad.write_text(src)
 page=b.new_page(viewport={"width":320,"height":480});page.goto(bad.as_uri(),wait_until="domcontentloaded");page.wait_for_function("document.documentElement.dataset.tideBoot==='ERROR'",timeout=15000)
 assert page.locator("#error").is_visible()
 results.append({"case":"corrupt_payload","visible_error":page.locator("#error p").inner_text(),"blocked":True});page.close()
 b.close()
(P/"open-receipt.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
print(json.dumps(results,ensure_ascii=False))
