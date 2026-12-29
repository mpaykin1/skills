"""Run OSS browser diagnostics on an unmodified HTML game. pip install playwright."""
import argparse,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('game');p.add_argument('--start',default='#play');p.add_argument('--chromium',default=os.getenv('CHROME_PATH'));p.add_argument('--modules',default=str(Path(__file__).parent/'node_modules'));a=p.parse_args()
root=Path(a.modules);url=Path(a.game).resolve().as_uri()
out=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for kind in ('axe','webgl-lint'):
  for mobile in ([False,True] if kind=='axe' else [False]):
   c=b.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},has_touch=mobile,is_mobile=mobile)
   pg=c.new_page();errors=[];logs=[]
   pg.on('pageerror',lambda e:errors.append(str(e)[:900]))
   pg.on('console',lambda m:logs.append({'type':m.type,'text':m.text[:900]}) if m.type in ('error','warning') else None)
   result={'tool':kind,'mobile':mobile}
   try:
    if kind=='webgl-lint':pg.add_init_script(path=str(root/'webgl-lint/webgl-lint.js'))
    pg.goto(url,wait_until='load');pg.wait_for_timeout(700)
    if kind=='axe':
     pg.add_script_tag(path=str(root/'axe-core/axe.min.js'))
     def audit():return pg.evaluate("async()=>{const r=await axe.run();return {passes:r.passes.length,incomplete:r.incomplete.map(x=>x.id),violations:r.violations.map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.map(n=>n.target)}))}}")
     result['start']=audit()
    pg.locator(a.start).click(timeout=6000);pg.wait_for_timeout(600)
    if kind=='axe':result['gameplay']=audit()
    if kind=='webgl-lint':
     result['instrumentation']=pg.evaluate("()=>!!Array.from(document.querySelectorAll('canvas')).map(c=>{try{return c.getContext('webgl2')||c.getContext('webgl')}catch(e){return null}}).find(g=>g&&g.getExtension('GMAN_debug_helper'))")
     pg.keyboard.down('w');pg.wait_for_timeout(1200);pg.keyboard.up('w')
   except Exception as e:result['probe_error']=str(e)[:1000]
   result['page_errors']=errors;result['warnings_errors']=logs[:12];out.append(result);c.close()
 b.close()
print(json.dumps(out,ensure_ascii=False,indent=2))
