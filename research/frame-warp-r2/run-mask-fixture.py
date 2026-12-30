from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
p=Path(__file__).parent
with sync_playwright() as q:
 b=q.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':96,'height':96});a=c.new_page();e=[];a.on('pageerror',lambda x:e.append(str(x)));a.on('console',lambda x:e.append(x.text) if x.type=='error' else None);a.goto((p/'mask-fixture.html').as_uri());r=a.evaluate('runMaskFixture()')
 b.close()
 assert len(r)==32 and all(x['ok'] for x in r) and not e
 (p/'gpu-mask-native.json').write_text(json.dumps({'status':'PASS','cases':r,'errors':e,'allReadbackBytes':sum(sum(i['copies']) for i in r),'maxMaskPixels':max(i['w']*i['h'] for i in r)},indent=2))
 print('GPU mask 32/32 exact',flush=True)
