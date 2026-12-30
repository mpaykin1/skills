from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib,time
P=Path.cwd();src=P/'w23-resume-sources';dst=P/'wyvern-w26/candidates';out=P/'wyvern-w26/native';out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
rows=[]
poses=[('Walk_InPlace',0,.85),('Walk_InPlace',.4,.85),('QuadWalk_InPlace',0,.85),('QuadWalk_InPlace',.45,.85),('Walk_RootMotion',.64,2.4),('QuadWalk_RootMotion',.9,3.1)]
views=[(kind,i,clip,t,v,z)for kind,z in [('near',1.55),('far',2.8),('close',1.0),('reverseClose',1.05)]for i,(clip,t,v)in enumerate(poses)]
views += [('portrait',i,clip,t,v,1.75)for i,(clip,t,v)in enumerate(poses)]
payload="""async()=>{const sha=async b=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",b))].map(x=>x.toString(16).padStart(2,"0")).join("");const r=[];for(let [k,v]of Object.entries(window.EMBEDDED_MODEL)){if(k==="recipes"){r.push({k,i:0,sha:await sha(new TextEncoder().encode(JSON.stringify(v)))});continue;}for(let [i,x]of(Array.isArray(v)?v:[v]).entries()){let a=Uint8Array.from(atob(x),c=>c.charCodeAt(0)),mode=a[0]===31&&a[1]===139?"gzip":a[0]===120?"deflate":null;if(mode)a=new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream(mode))).arrayBuffer());r.push({k,i,bytes:a.length,sha:await sha(a)})}}return r}"""
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name in ['Crownback','Ironback','Needlewing','Reedclaw']:
  r={'name':name,'runs':{}};rows.append(r)
  for kind in ['source','candidate']:
   q=(src/(name+'-W22-Exact-Joint-Source.html'))if kind=='source'else(dst/(name+'-W26-Exact125.html'))
   c=b.new_context(offline=True,viewport={'width':512,'height':512},device_scale_factor=1,has_touch=True);p=c.new_page();errors=[];http=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);p.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None)
   t=time.monotonic();p.goto(q.as_uri()+'#qa',wait_until='commit');p.wait_for_function('()=>{if(document.body.dataset.error)throw Error(document.body.dataset.error);return window.testState?.textureReady&&!document.getElementById("w26-status")}',timeout=120000)
   st=p.evaluate('window.testState');assert not st['errors'];cold=time.monotonic()-t
   x={'sha':sha(q.read_bytes()),'cold_s':cold,'clipNames':st['clips'],'triangles':st['modelTris'],'payload':p.evaluate(payload),'transport':p.evaluate('window.packReceipt'),'frames':[],'errors':errors,'http':http,'gl':[]};r['runs'][kind]=x
   if kind=='candidate':assert p.evaluate('!document.getElementById("w26-data")&&encoded125===null')
   for view,i,clip,t,v,z in views:
    if view=='portrait' and i==0:p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(100)
    p.evaluate('([clip,t,v,z])=>testPose(clip,t,v,z)',[clip,t,v+(3.141592653589793 if view=='reverseClose'else 0),z])
    png=p.screenshot(timeout=90000);x['frames'].append([view,i,clip,sha(png)])
    err=p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()');x['gl'].append(err);assert err==0
    if view=='close' and i==4 or view=='portrait' and i==2:(out/f'{name}-{kind}-{view}.png').write_bytes(png)
   # real moving cold portrait and touch, on candidate isolated from visual comparisons
   if kind=='candidate':
    cdp=c.new_cdp_session(p);before=p.evaluate('testInspectState()')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':120,'y':420,'id':1}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':245,'y':390,'id':1}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});orbit=p.evaluate('()=>{testRender();return testInspectState()}')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':140,'y':440,'id':1},{'x':250,'y':440,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':130,'y':440,'id':1},{'x':260,'y':440,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':95,'y':440,'id':1},{'x':295,'y':440,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});close=p.evaluate('()=>{testRender();return testInspectState()}');x['touch']={'orbit':orbit['theta']!=before['theta'],'pinch':close['zoom']<orbit['zoom']};assert all(x['touch'].values())
   c.close();assert not errors and not http
  a=r['runs']['source'];v=r['runs']['candidate'];r['exact']={'frames':a['frames']==v['frames'],'payload':a['payload']==v['payload'],'clipNames':a['clipNames']==v['clipNames'],'triangles':a['triangles']==v['triangles'],'transport':a['transport']==v['transport']}
  (out/'receipt.json').write_text(json.dumps(rows,indent=2));print(name,r['exact'],a['cold_s'],v['cold_s'],flush=True);assert all(r['exact'].values())
 # Corrupt first payload digit inside actual source file, ensure visible fail-closed.
 p0=dst/'Crownback-W26-Exact125.html';bb=bytearray(p0.read_bytes());tag=b'<script id="w26-data" type="application/octet-stream">';i=bb.index(tag)+len(tag);bb[i]=1 if bb[i]!=1 else 2
 bad=out/'corrupt.html';bad.write_bytes(bb);c=b.new_context(offline=True,viewport={'width':390,'height':844});p=c.new_page();p.goto(bad.as_uri(),wait_until='commit');p.wait_for_function('document.querySelector("#w26-status")?.textContent.includes("failed")',timeout=10000);negative=p.evaluate('()=>({message:document.querySelector("#w26-status").textContent,ready:!!window.testState?.textureReady,frames:window.testState?.frames||0})');assert not negative['ready'] and negative['frames']==0;(out/'negative.json').write_text(json.dumps(negative,indent=2));print('negative',negative,flush=True);c.close();b.close()
