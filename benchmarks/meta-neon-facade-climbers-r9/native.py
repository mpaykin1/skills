from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np,json,base64,io,time,math,hashlib
P=Path.cwd();meta=json.load(open('build.json'));r={'build':meta,'runs':[]}
def delta(a,b):
 d=np.abs(a-b);return {'pixels3':int((d.max(2)>=3).sum()),'mae':float(d.mean())}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh in [('landscape',(1280,720)),('portrait',(540,960))]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=mode=='portrait');p=c.new_page();q={'mode':mode,'errors':[],'http':[],'frames':[]};r['runs'].append(q);p.on('pageerror',lambda e:q['errors'].append(str(e)));p.on('console',lambda e:q['errors'].append(e.text) if e.type=='error' else None);p.on('request',lambda req:q['http'].append(req.url) if req.url.startswith(('http:','https:')) else None)
  try:
   t=time.monotonic();p.goto((P/'NeonCityR9.html').as_uri(),wait_until='commit');p.wait_for_selector('#boot',state='attached',timeout=15000);q['loader_seen']=True;p.wait_for_function('()=>{if(window.__cityFailure)throw Error(window.__cityFailure);return window.__metaBootReady&&window.__cityQA&&window.__cityFrames>1}',timeout=180000);q['cold_s']=time.monotonic()-t
   q['hashes']=p.evaluate('async()=>Promise.all([...window.__sourceRawRegions,window.__climberRaw].map(async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b))).map(x=>x.toString(16).padStart(2,"0")).join("")))');assert q['hashes']==meta['source_assets_exact']+[meta['plant_sha']]
   q['stats']=p.evaluate('__cityQA.climberStats');q['gpu_bytes']=p.evaluate('__cityQA.climberBytes')
   def shot(name,on=True,wind=True,refl=True,light=True,cam=[[0,6,-4],.12,.03,45],tick=240):
    f=p.evaluate('__cityFrames');p.evaluate('([on,wind,refl,light,cam,tick])=>{let q=__cityQA;q.pause(true);q.setCamera(...cam);q.seek(tick/60);q.setGpuSparks(true);q.setSparkLegacy(false);q.setSparkReflection(true);q.setEffects(true,true,true);q.setBloom(true);q.setBloomReflection(true);q.setBloomStrength(.32);q.setClimbers(on);q.setClimberWind(wind);q.setClimberReflection(refl);q.setClimberLight(light);q.step()}',[on,wind,refl,light,cam,tick]);p.wait_for_function('f=>__cityFrames>f',arg=f,timeout=90000);z=p.evaluate('()=>({draw:__climberDraw,emission:__cityQA.bloomRead(false),mirror:__cityQA.bloomRead(true),gl:document.querySelector("canvas").getContext("webgl2").getError()})');q['frames'].append({'name':name,**z});px=base64.b64decode(p.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]'));(P/f'{mode}-{name}.png').write_bytes(px);return np.asarray(Image.open(io.BytesIO(px)).convert('RGB')).astype(np.int16),z
   off,eo=shot('off',False);on,en=shot('on');off2,_=shot('off-return',False);re,_=shot('reon');old=np.asarray(Image.open(P.parent/'neon-city-r8-bloom'/f'{mode}-on.png').convert('RGB')).astype(np.int16)
   q['R8_off_exact']=bool(np.array_equal(off,old));q['off_return_exact']=bool(np.array_equal(off,off2));q['on_return_exact']=bool(np.array_equal(on,re));q['delta']=delta(on,off);q['main_signal_exact']=eo['emission']==en['emission'];q['mirror_signal_exact']=eo['mirror']==en['mirror']
   nr,_=shot('no-reflection',refl=False);q['reflection_delta']=delta(on,nr)
   # Three distinct actual species and one near hero plant, same root/camera for all states.
   picks=[20,21,0,1,2] if mode=='landscape' else [20,21,1]
   q['closes']=[]
   for k in picks:
    pp=next(x for x in q['stats']if x['i']==k);n=pp['normal'];cam=[pp['origin'],.04,math.atan2(n[0],-n[2]),4.0]
    a,za=shot(f'c{k}-off',False,cam=cam);v,zv=shot(f'c{k}-on',cam=cam);w0,_=shot(f'c{k}-wind-off',wind=False,cam=cam);l0,_=shot(f'c{k}-light-off',light=False,cam=cam)
    q['closes'].append({'id':k,'species':pp['species'],'delta':delta(v,a),'wind':delta(v,w0),'light':delta(v,l0),'main_signal_exact':za['emission']==zv['emission'],'mirror_signal_exact':za['mirror']==zv['mirror'],'draw':zv['draw']});print(mode,k,q['closes'][-1],flush=True)
   main,_=shot('hero-final')
   if mode=='portrait':
    before=p.evaluate('document.querySelector("canvas").toDataURL()');tapped=None
    for x,y in [(90,450),(450,450),(120,580),(420,580),(270,500)]:
     p.touchscreen.tap(x,y);f=p.evaluate('__cityFrames');p.evaluate('__cityQA.step()');p.wait_for_function('f=>__cityFrames>f',arg=f)
     if p.evaluate('__cityState.inspect'):tapped=[x,y];break
    if tapped:
     p.touchscreen.tap(*tapped);f=p.evaluate('__cityFrames');p.evaluate('__cityQA.step()');p.wait_for_function('f=>__cityFrames>f',arg=f)
    q['touch_picked']=tapped;q['touch_return_exact']=bool(tapped and before==p.evaluate('document.querySelector("canvas").toDataURL()'))
   q['status']='PASS_SCOPED' if q['R8_off_exact'] and q['off_return_exact'] and q['on_return_exact'] and q['delta']['pixels3']>50 and any(z['wind']['pixels3']>20 and z['light']['pixels3']>20 for z in q['closes']) and not q['errors'] and not q['http'] and all(z['gl']==0 for z in q['frames']) and (mode!='portrait' or q['touch_return_exact']) else 'HOLD'
  except Exception as e:q['status']='HOLD';q['fatal']=str(e)
  print(mode,q['status'],q.get('fatal'),q.get('delta'),q.get('main_signal_exact'),q.get('mirror_signal_exact'),flush=True);(P/'receipt.json').write_text(json.dumps(r,indent=2));c.close()
 b.close()
