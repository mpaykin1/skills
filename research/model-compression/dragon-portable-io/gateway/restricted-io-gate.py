#!/usr/bin/env python3
"""Actual offline browser startup gate under denied native file/Blob I/O.
This does not replace gameplay, source parity, or physical device testing.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,hashlib,json,base64,io
from PIL import Image
DENY_NATIVE_IO="""(()=>{window.__deniedIO=[];const fail=(name)=>function(){__deniedIO.push(name);throw new DOMException('The I/O read operation failed.','NotReadableError')};for(const key of ['Blob','FileReader','Worker','DecompressionStream','CompressionStream','fetch'])Object.defineProperty(window,key,{value:fail(key),configurable:true,writable:true});URL.createObjectURL=fail('createObjectURL');URL.revokeObjectURL=fail('revokeObjectURL')})()"""
def main():
 p=argparse.ArgumentParser();p.add_argument('--html',required=True);p.add_argument('--sha256',required=True);p.add_argument('--browser',required=True);p.add_argument('--ready-js',required=True);p.add_argument('--canvas',default='canvas');p.add_argument('--output',required=True);p.add_argument('--timeout-ms',type=int,default=240000);a=p.parse_args()
 src=Path(a.html).resolve();assert hashlib.sha256(src.read_bytes()).hexdigest()==a.sha256,'source hash mismatch'
 rows=[]
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=a.browser,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  for ori,wh,touch in [('landscape',(720,480),False),('portrait',(390,844),True)]:
   c=b.new_context(offline=True,viewport=dict(width=wh[0],height=wh[1]),has_touch=touch);pg=c.new_page();errors=[];http=[];pg.add_init_script(DENY_NATIVE_IO)
   pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);pg.on('request',lambda r:http.append(r.url)if r.url.startswith(('http:','https:'))else None)
   try:
    pg.goto(src.as_uri(),wait_until='domcontentloaded');pg.wait_for_function(f'()=>({a.ready_js})||!!document.body.dataset.error',timeout=a.timeout_ms);assert pg.evaluate(a.ready_js),pg.evaluate('document.body.dataset.error')
    calls=pg.evaluate('__deniedIO');assert not calls and not errors and not http,(calls,errors,http)
    result=pg.locator(a.canvas).evaluate("""e=>({w:e.width,h:e.height,png:e.toDataURL('image/png')})""")
    raw=base64.b64decode(result['png'].split(',')[1]);im=Image.open(io.BytesIO(raw)).convert('RGB');assert result['w']>1 and result['h']>1 and any(lo!=hi for lo,hi in im.getextrema()),'blank renderer'
    row={'orientation':ori,'ready':True,'visibleNonuniformCanvas':True,'pngSHA':hashlib.sha256(raw).hexdigest(),'deniedCalls':calls,'errors':errors,'http':http,'scope':'real current Chromium restricted API startup, not physical iPhone'}
   except Exception as e:
    row={'orientation':ori,'ready':False,'HOLD':str(e),'errors':errors,'http':http}
   rows.append(row);Path(a.output).write_text(json.dumps({'targetSHA':a.sha256,'rows':rows,'status':'PASS' if len(rows)==2 and all(r['ready']for r in rows) else 'HOLD'},indent=2));c.close()
  b.close()
 return 0 if len(rows)==2 and all(r['ready'] for r in rows) else 1
if __name__=='__main__':raise SystemExit(main())
