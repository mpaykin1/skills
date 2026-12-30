from pathlib import Path
import json,hashlib,base64,time,os,re,gzip
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
p=Path(__file__).resolve().parent;out=p.parent/'native';f=p.parent/'VoxelVale1.html';a=p.parent/'local/VoxelVale1-native-original.html';h=lambda x:hashlib.sha256(x).hexdigest()
pat=rb'Uint8Array\.from\(atob\("([A-Za-z0-9+/=]+)"\)'
oldPacked=re.search(pat,a.read_bytes()).group(1);newPacked=re.search(pat,f.read_bytes()).group(1);assert oldPacked==newPacked
raw=gzip.decompress(base64.b64decode(newPacked))
corrupt=p.parent/'local/corrupt.html';v=bytearray(f.read_bytes());off=re.search(pat,v).start(1);v[off]=ord('B') if v[off]!=ord('B') else ord('A');corrupt.write_bytes(v)
r={'old_html_sha256':h(a.read_bytes()),'final_html_sha256':h(f.read_bytes()),'exact_compressed_payload':True,'exact_decoded_payload_sha256':h(raw),'runs':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/tmp/astra-veil-qa/browser/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for name,base,w,ht,touch,mode in [('landscape','landscape',844,490,False,'native'),('portrait','portrait',390,700,True,'native'),('portrait-fallback','portrait',390,700,True,'fallback'),('portrait-fallback-no-subtle','portrait',390,700,True,'fallback-no-subtle')]:
  ctx=b.new_context(viewport={'width':w,'height':ht},device_scale_factor=1,has_touch=touch,offline=True);pg=ctx.new_page();err=[];net=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda e:err.append(e.text) if e.type=='error' else None);pg.on('request',lambda req:net.append(req.url) if req.url.startswith(('http:','https:')) else None)
  if mode=='fallback-no-subtle':pg.add_init_script("Object.defineProperty(globalThis.crypto,'subtle',{value:undefined});Object.defineProperty(globalThis,'DecompressionStream',{value:undefined});")
  start=time.monotonic();pg.goto(f.as_uri()+('#fallback' if mode.startswith('fallback') else ''),wait_until='domcontentloaded');pg.wait_for_function("document.body.dataset.ready==='1' || document.body.dataset.error",timeout=45000);assert pg.evaluate("document.body.dataset.ready")== '1',pg.evaluate("document.body.dataset.error");cold=time.monotonic()-start
  pg.evaluate("window.__META.freeze(0)");s=pg.evaluate("window.__META.state()");z=base64.b64decode(pg.evaluate("window.__META.snapshot().split(',')[1]"));fp=out/f'{name}-final-overview.png';fp.write_bytes(z)
  eq=np.array_equal(np.array(Image.open(fp)),np.array(Image.open(out/f'{base}-overview.png')));unpack=pg.evaluate("document.body.dataset.unpack");integrity=pg.evaluate("document.body.dataset.integrity")
  assert s['gl']==0 and not err and not net and eq and unpack==('native' if mode=='native' else 'fflate')
  assert integrity==('crc32' if mode=='fallback-no-subtle' else 'sha256-and-crc32')
  r['runs'].append({'name':name,'cold_seconds':cold,'state':s,'errors':err,'network':net,'png_sha':h(z),'pixel_exact_old_overview':eq,'unpack':unpack,'integrity':integrity});print(r['runs'][-1],flush=True);ctx.close()
 ctx=b.new_context(offline=True);pg=ctx.new_page();pg.goto(corrupt.as_uri());pg.wait_for_function('document.body.dataset.error');bad=pg.evaluate("({error:document.body.dataset.error,canvas:document.querySelectorAll('canvas').length,meta:!!window.__META,loader:document.getElementById('loader').textContent})");assert bad['error']=='packed payload integrity' and bad['canvas']==0 and not bad['meta'];r['corrupt']=bad;ctx.close()
 ctx=b.new_context(java_script_enabled=False,offline=True);pg=ctx.new_page();pg.goto(f.as_uri());assert pg.locator('noscript').inner_text().startswith('JavaScript is required');r['noscript_visible']=True;ctx.close();b.close()
(p/'native-final-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
