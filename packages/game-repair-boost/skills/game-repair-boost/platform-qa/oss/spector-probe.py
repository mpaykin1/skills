"""Capture actual WebGL frame from a temporary standalone HTML copy, never modify original."""
import argparse,json,os,re,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('game');p.add_argument('--start',default='#play');p.add_argument('--chromium',default=os.getenv('CHROME_PATH'));p.add_argument('--module',default=str(Path(__file__).parent/'node_modules/spectorjs/dist/spector.bundle.js'));a=p.parse_args()
src=Path(a.game).resolve();html=src.read_text();pos=html.lower().find('<script',html.lower().find('<body'))
if pos<0:raise SystemExit('Specify standalone HTML with body script after canvas')
inject='<script src="'+Path(a.module).resolve().as_uri()+'"></script><script>window.__qaSpector=new SPECTOR.Spector();window.__qaSpector.spyCanvases();window.__qaSpector.onCapture.add(c=>window.__qaCapture=c);</script>'
with tempfile.NamedTemporaryFile('w',suffix='.html',dir=src.parent,encoding='utf8') as f:
 f.write(html[:pos]+inject+html[pos:]);f.flush()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  pg=b.new_page(viewport={'width':960,'height':540});err=[];pg.on('pageerror',lambda e:err.append(str(e)))
  pg.goto(Path(f.name).as_uri());pg.locator(a.start).click();pg.wait_for_timeout(800)
  pg.evaluate("()=>window.__qaSpector.captureCanvas(document.querySelector('canvas'))")
  pg.wait_for_function('!!window.__qaCapture',timeout=15000)
  print(json.dumps({'capture':pg.evaluate("()=>({commands:window.__qaCapture.commands.length,drawCalls:window.__qaCapture.commands.filter(c=>/draw/i.test(c.name||'')).length})"),'page_errors':err}))
  b.close()
