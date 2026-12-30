from playwright.sync_api import sync_playwright
import numpy as np,json,time,base64
from pathlib import Path
P=Path.cwd();D=json.load(open('probe-data.json'));ref=np.asarray(D['reference'],np.int16).reshape(2,-1,4);r=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh in [('landscape',(640,400)),('portrait',(390,640))]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]});p=c.new_page();rec={'mode':mode,'JS':[],'HTTP':[]};p.on('pageerror',lambda e:rec['JS'].append(str(e)));p.on('console',lambda e:rec['JS'].append(e.text) if e.type=='error' else None);p.on('request',lambda e:rec['HTTP'].append(e.url)if e.url.startswith(('http:','https:'))else None)
  t=time.monotonic();p.goto((P/'private-probe.html').as_uri(),wait_until='commit');p.wait_for_function('window.__probeReady===true',timeout=60000);rec['startupS']=time.monotonic()-t
  arr=[]
  for i,v in enumerate([False,True,False,True]):
   a=np.asarray(p.evaluate('v=>draw(v)',v),np.int16).reshape(-1,4);arr.append(a)
   if i<2:(P/f'{mode}-{i}.png').write_bytes(base64.b64decode(p.evaluate('document.querySelector("canvas").toDataURL().split(",")[1]')))
  rec['offExact']=bool(np.array_equal(arr[0],arr[2]));rec['onExact']=bool(np.array_equal(arr[1],arr[3]));rec['reference']=[{'max':int(np.abs(x-y).max()),'mae':float(np.abs(x-y).mean()),'channelsOver2':int((np.abs(x-y)>2).sum())}for x,y in zip(arr[:2],ref)]
  rec['changedProbes']=int(np.count_nonzero(np.any(arr[0]!=arr[1],axis=1)));rec['GL']=p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()');rec['status']='PASS' if rec['offExact'] and rec['onExact'] and rec['changedProbes']>0 and all(x['max']<=2 for x in rec['reference']) and not(rec['JS']or rec['HTTP']or rec['GL']) else 'HOLD'
  print(rec,flush=True);r.append(rec);Path('webgl-receipt.json').write_text(json.dumps(r,indent=2));c.close()
 b.close()
