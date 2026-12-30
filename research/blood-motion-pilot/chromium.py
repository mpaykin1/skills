from pathlib import Path
import json
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page();errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
 page.goto((p/'BloodPilot.html').as_uri());page.wait_for_function("document.querySelector('#boot').textContent!=='Checking…'",timeout=30000);assert page.locator('#boot').inner_text()=='READY',page.locator('#boot').inner_text()
 r=page.evaluate('window.receipt');r['errors']=errors;r['http']=requests;assert not errors and not requests
 (p/'chromium-receipt.json').write_text(json.dumps(r,indent=2));print({k:v for k,v in r.items() if k!='rounds'})
 b.close()
