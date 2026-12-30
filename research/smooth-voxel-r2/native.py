from pathlib import Path
import json,hashlib,base64,time,os,re
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
p=Path(__file__).resolve().parent;out=p.parent/'native';out.mkdir(exist_ok=True);f=p.parent/'VoxelVale2.html'
prior=p.parent.parent/'meta-smooth-voxel-r1/native'
h=lambda x:hashlib.sha256(x).hexdigest();r={'sha256':h(f.read_bytes()),'runs':[],'scope':'Actual R2 fixed-boundary mixed triangle resolution, original R1 signed volume and active render/collision; no actual device FPS or adaptive voxel density claim.'}
corrupt=p.parent/'local/corrupt.html';v=bytearray(f.read_bytes());off=re.search(rb'Uint8Array\.from\(atob\("([A-Za-z0-9+/=]+)"\)',v).start(1);v[off]=ord('B') if v[off]!=ord('B') else ord('A');corrupt.write_bytes(v)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/tmp/astra-veil-qa/browser/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for name,w,ht,touch,mode in [('landscape',844,490,False,'native'),('portrait',390,700,True,'native'),('portrait-fallback',390,700,True,'fallback'),('portrait-fallback-no-subtle',390,700,True,'fallback-no-subtle')]:
  ctx=b.new_context(viewport={'width':w,'height':ht},device_scale_factor=1,has_touch=touch,offline=True);pg=ctx.new_page();rec={'name':name,'frames':{},'states':{},'errors':[],'network':[]};r['runs'].append(rec)
  pg.on('pageerror',lambda e:rec['errors'].append(str(e)));pg.on('console',lambda e:rec['errors'].append(e.text) if e.type=='error' else None);pg.on('request',lambda req:rec['network'].append(req.url) if req.url.startswith(('http:','https:')) else None)
  if mode=='fallback-no-subtle':pg.add_init_script("Object.defineProperty(globalThis.crypto,'subtle',{value:undefined});Object.defineProperty(globalThis,'DecompressionStream',{value:undefined});")
  st=time.monotonic();pg.goto(f.as_uri()+('#fallback' if mode.startswith('fallback') else ''),wait_until='domcontentloaded');pg.wait_for_function("document.body.dataset.ready==='1' || document.body.dataset.error",timeout=45000);assert pg.evaluate("document.body.dataset.ready")=='1',pg.evaluate("document.body.dataset.error");rec['cold_seconds']=time.monotonic()-st
  rec['unpack']=pg.evaluate("document.body.dataset.unpack");rec['integrity']=pg.evaluate("document.body.dataset.integrity");assert rec['unpack']==('native' if mode=='native' else 'fflate'),rec;assert rec['integrity']==('crc32' if mode=='fallback-no-subtle' else 'sha256-and-crc32')
  pg.evaluate("window.__META.freeze(0)")
  def press(k):
   if touch:pg.locator('#'+k).tap()
   else:pg.locator('#'+k).click()
  def snap(k):
   z=base64.b64decode(pg.evaluate("window.__META.snapshot().split(',')[1]"));state=pg.evaluate("window.__META.state()");assert state['gl']==0 and not rec['errors'] and not rec['network'] and state['lodReady'] and state['fallbacks']==0,state
   path=out/f'{name}-{k}.png';path.write_bytes(z);im=np.array(Image.open(path));assert np.unique(im.reshape(-1,im.shape[-1]),axis=0).shape[0]>1000
   rec['states'][k]=state;rec['frames'][k]=h(z);print(name,k,state['triangles'],state['levels'],flush=True);return im,state
  a,s=snap('hq');base='landscape' if name=='landscape' else 'portrait';assert s['triangles']==24700
  old=np.array(Image.open(prior/f'{base}-final-overview.png'));rec['hq_matches_r1_pixels']=bool(np.array_equal(a,old));assert rec['hq_matches_r1_pixels']
  if mode.startswith('fallback'):
   press('far');im,s=snap('far');assert s['triangles']==7584;press('hq');im,s=snap('hq-return');assert np.array_equal(im,a);rec['status']='PASS_SCOPED';ctx.close();continue
  press('mid');mid,s=snap('mid');assert s['triangles']==14042
  press('far');far,s=snap('far');assert s['triangles']==7584
  assert np.count_nonzero(np.any(a!=mid,axis=2))>100 and np.count_nonzero(np.any(mid!=far,axis=2))>100
  press('mix');mix,s=snap('mix');assert s['triangles']==15762 and min(s['levels'])>0
  press('terrace');t,s=snap('terrace-mix');press('edit');ed,s=snap('terrace-edit-mix');assert s['edit']==1 and s['triangles']!=15762 and len(s['changed'])==12
  rec['edit_pixels']=int(np.count_nonzero(np.any(t!=ed,axis=2)));assert rec['edit_pixels']>100
  press('undo');u,s=snap('terrace-undo-mix');assert s['triangles']==15762 and np.array_equal(u,t)
  rec['undo_pixel_exact']=True
  press('overview');m,s=snap('mix-return');assert np.array_equal(m,mix)
  press('auto');au,s=snap('auto-overview');assert s['triangles']<24700
  press('cave');ca,s=snap('auto-cave');assert s['levels'][0]>0 and s['triangles']!=24700
  press('overview');press('hq');a2,s=snap('hq-return');assert np.array_equal(a,a2);rec['hq_return_pixel_exact']=True
  # Real active browser collider, closed-boundary exact input from CPU audit; requires no change in scene.
  hit=pg.evaluate("window.__META.probeRay([-0.29146395102143285,-5.889641231298446,-13.519475837424398],[-0.012194372713565826,0.9995384812355042,0.027822624891996384])");assert hit and abs(hit['distance']-.7)<1e-5,hit;rec['seam_ray']=hit
  rec['status']='PASS_SCOPED';ctx.close()
 ctx=b.new_context(offline=True);pg=ctx.new_page();pg.goto(corrupt.as_uri());pg.wait_for_function('document.body.dataset.error');bad=pg.evaluate("({error:document.body.dataset.error,canvas:document.querySelectorAll('canvas').length,meta:!!window.__META,loader:document.getElementById('loader').textContent})");assert bad['error']=='packed payload integrity' and bad['canvas']==0 and not bad['meta'];r['corrupt']=bad;ctx.close()
 ctx=b.new_context(java_script_enabled=False,offline=True);pg=ctx.new_page();pg.goto(f.as_uri());assert pg.locator('noscript').inner_text().startswith('JavaScript is required');r['noscript_visible']=True;ctx.close();b.close()
(p/'native-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
