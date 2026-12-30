from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path.cwd()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':360,'height':640});x=c.new_page();x.goto((p/'corrupt-dynamic-gi.html').as_uri(),wait_until='commit',timeout=60000);x.wait_for_function('!!window.__cityFailure',timeout=60000);q=x.evaluate('()=>({failure:__cityFailure,ready:!!window.__metaBootReady,frames:window.__cityFrames||0,error:document.getElementById("error").textContent,visible:document.getElementById("error").style.display==="grid"})');assert 'dynamic neon GI integrity' in q['failure'] and not q['ready'] and q['frames']==0 and q['visible'];b.close()
(p/'negative-receipt.json').write_text(json.dumps(q,indent=2));print(q)
