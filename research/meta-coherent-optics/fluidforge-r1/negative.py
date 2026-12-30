from pathlib import Path
from playwright.sync_api import sync_playwright
import json
P=Path(__file__).parent;src=(P/'Tide4.html').read_text();k=src.index('var packed="')+len('var packed="');ch=src[k];bad=P/'Tide4-bad.html';bad.write_text(src[:k]+('!' if ch!='!'else '#')+src[k+1:])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':390,'height':700},java_script_enabled=False);s=c.new_page();s.goto((P/'Tide4.html').as_uri(),wait_until='domcontentloaded');s.locator('#loading').wait_for(state='visible');first=s.locator('#loading').is_visible();c.close()
 c=b.new_context(offline=True,viewport={'width':390,'height':700});s=c.new_page();s.goto(bad.as_uri(),wait_until='commit');s.wait_for_function("document.documentElement.dataset.tideBoot==='ERROR'");r=s.evaluate("()=>({error:document.getElementById('error').textContent,visible:document.getElementById('error').classList.contains('show'),ready:!!window.__tideline,renderer:!!document.querySelector('#stage canvas')})");r['disabled_js_visible']=first;assert first and r['visible'] and not r['ready']and not r['renderer'] and 'Повреждён' in r['error'];(P/'negative-receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r);b.close()
