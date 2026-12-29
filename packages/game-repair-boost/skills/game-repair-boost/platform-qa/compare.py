"""Desktop/mobile smoke test for standalone HTML versions; optional real-start and game-state hooks.
pip install playwright; playwright install chromium. No game modification.
Usage: python compare.py BASELINE CANDIDATE --start '#play' --state 'window.__metaGamesState()'
"""
import argparse, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('baseline');p.add_argument('candidate')
p.add_argument('--start');p.add_argument('--state')
p.add_argument('--output',default='qa-comparison')
p.add_argument('--chromium',default=os.getenv('GAMEALIA_CHROMIUM'))
a=p.parse_args()
out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
result=[]
with sync_playwright() as pw:
    args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
    b=pw.chromium.launch(executable_path=a.chromium,args=args)
    for name,src in [('baseline',a.baseline),('candidate',a.candidate)]:
        file=Path(src).resolve()
        for mobile in (False, True):
            m={'width':390,'height':844} if mobile else {'width':1280,'height':720}
            c=b.new_context(viewport=m,is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
            pg=c.new_page(); errors=[]; requests=[]
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('requestfailed',lambda rq:requests.append({'url':rq.url,'failure':rq.failure}))
            item={'version':name,'mobile':mobile,'bytes':file.stat().st_size}
            prefix=f'{name}-{"mobile" if mobile else "desktop"}'
            try:
                pg.goto(file.as_uri(),wait_until='load',timeout=20000)
                pg.wait_for_timeout(700)
                pg.screenshot(path=str(out/(prefix+'-before.png')))
                item['canvases']=pg.locator('canvas').count()
                item['overflow']=pg.evaluate('document.documentElement.scrollWidth > innerWidth')
                if a.start:
                    pg.locator(a.start).click(timeout=5000)
                    pg.wait_for_timeout(300)
                    if a.state: item['start_state']=pg.evaluate(a.state)
                    if not mobile:
                        pg.keyboard.down('w');pg.wait_for_timeout(1200);pg.keyboard.up('w')
                    else:
                        item['touch_probe']='not tested; specify real game touch controls'
                    if a.state: item['after_state']=pg.evaluate(a.state)
                    pg.screenshot(path=str(out/(prefix+'-after.png')))
                else: item['gameplay']='not tested; supply game-specific start and actions'
            except Exception as e: item['probe_error']=str(e)
            item['page_errors']=errors;item['failed_requests']=requests
            result.append(item);c.close()
    b.close()
print(json.dumps(result,ensure_ascii=False,indent=2))
