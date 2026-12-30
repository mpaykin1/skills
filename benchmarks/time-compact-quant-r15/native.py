from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,hashlib,base64,numpy as np,io
from PIL import Image
P=Path.cwd();h=P/'Time15.html';meta=json.load(open('build-receipt.json'));assert hashlib.sha256(h.read_bytes()).hexdigest()==meta['candidate'];out=P/'native';out.mkdir(exist_ok=True)
r={'sha':meta['candidate'],'runs':[]}
def delta(a,b):d=np.max(abs(a-b),2);return {'pixels3':int((d>=3).sum()),'mae':float(np.mean(abs(a-b)))}
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh,touch in [('landscape',(480,310),False),('portrait',(320,480),True)]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=touch);p=c.new_page();z={'mode':mode,'errors':[],'http':[],'states':{}};r['runs'].append(z);p.on('pageerror',lambda e:z['errors'].append(str(e)));p.on('console',lambda e:z['errors'].append(e.text) if e.type=='error' else None);p.on('request',lambda e:z['http'].append(e.url) if e.url.startswith(('http:','https:')) else None)
  def wait(expr,ms=120000):p.wait_for_function('()=>{if(window.__cityFailure)throw Error(window.__cityFailure);return '+expr+'}',timeout=ms)
  def shot(n):
   state=p.evaluate('()=>({hands:__actualHandsProof,bridge:__timeQA.probe(),gl:document.querySelector("canvas").getContext("webgl2").getError()})');z['states'][n]=state
   px=base64.b64decode(p.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]'));(out/f'{mode}-{n}.png').write_bytes(px);return np.asarray(Image.open(io.BytesIO(px)).convert('RGB')).astype(np.int16)
  def fixed(n,phase=(0,0),rig=True,digits=True,on=True,idle=None):
   f=p.evaluate('__cityFrames');p.evaluate('([phase,rig,digits,on,idle])=>{let q=__cityQA;q.pause(true);q.seek(4);q.setHands(on);q.setHandRig(rig);q.setHandDigits(digits);q.setHandPhases(...phase);if(idle!==null)q.setHandIdleTime(idle);q.step()}',[list(phase),rig,digits,on,idle]);wait('__cityFrames>'+str(f));return shot(n)
  try:
   t=time.monotonic();p.goto(h.as_uri(),wait_until='commit',timeout=120000);wait('!!window.__metaBootReady&&!!window.__actualHandsProof&&window.__cityFrames>1',200000);z['cold_s']=time.monotonic()-t
   z['source_hashes']=p.evaluate('async()=>Promise.all(window.__sourceRawRegions.map(async x=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",x))).map(v=>v.toString(16).padStart(2,"0")).join("")))');assert z['source_hashes']==meta['asset_hashes']
   off=fixed('off',on=False);neutral=fixed('neutral');old=P.parent/'time-bridge-r12-texture-test/native';z['R12_off_exact']=np.array_equal(off,np.asarray(Image.open(old/f'{mode}-off.png').convert('RGB')).astype(np.int16));z['R12_neutral_exact']=np.array_equal(neutral,np.asarray(Image.open(old/f'{mode}-neutral.png').convert('RGB')).astype(np.int16))
   for name,phase in [('left',(1,0)),('right',(0,1))]:
    a=fixed(name+'-root-only',phase,rig=False);w=fixed(name+'-wrist-only',phase,digits=False);f=fixed(name+'-full',phase);again=fixed(name+'-repeat',phase)
    z[name]={'wrist':delta(w,a),'finger_only':delta(f,w),'total':delta(f,a),'return_exact':bool(np.array_equal(f,again)),'draws':z['states'][name+'-full']['hands']['draws'],'clearance':z['states'][name+'-full']['hands']['evidence']}
   idle0=fixed('idle0',idle=0);idle1=fixed('idle1',idle=.75);idle2=fixed('idle2',idle=1.5);idle3=fixed('idle3',idle=2.25);z['idle_deltas']=[delta(idle0,idle1),delta(idle1,idle2),delta(idle2,idle3)];z['idle_clock_inactive']=all(z['states'][n]['bridge']['rate']==0 and z['states'][n]['bridge']['fx']['rate']==1 for n in ['idle0','idle1','idle2','idle3'])
   ret=fixed('neutral-return');z['return_exact']=bool(np.array_equal(neutral,ret))
   # actual user keyboard/touch and live automatic idle
   p.evaluate('()=>{__cityQA.resetHands();__cityQA.setHandDigits(true);__cityQA.setHandRig(true);__cityQA.pause(false)}')
   wait('__actualHandsProof.idleTime>.3');shot('actual-idle')
   def control(key,sel):
    if touch:p.locator(sel).tap()
    else:p.keyboard.press(key)
   control('KeyR','[data-rate="-1"]');wait('__actualHandsProof.phases[0]>.85&&__actualHandsProof.actualClock.bridge<120');shot('actual-left')
   control('Space','[data-rate="0"]');wait('__actualHandsProof.phases[0]<.001')
   control('KeyQ','[data-fxrate="0"]');wait('__actualHandsProof.phases[1]>.85&&__actualHandsProof.actualClock.fxRate===0');shot('actual-right')
   control('KeyZ','[data-fxrate="1"]');wait('__actualHandsProof.phases[1]<.001');shot('release')
   z['status']='PASS_SCOPED' if z['R12_off_exact'] and z['return_exact'] and z['idle_clock_inactive'] and max(x['pixels3'] for x in z['idle_deltas'])>500 and all(z[n]['wrist']['pixels3']>100 and z[n]['finger_only']['pixels3']>100 and z[n]['draws']==10 and z[n]['return_exact'] and all(q['ok'] for q in z[n]['clearance']) for n in ['left','right']) and not z['errors'] and not z['http'] and all(v['gl']==0 for v in z['states'].values()) else 'HOLD'
  except Exception as e:z['status']='HOLD';z['fatal']=str(e)
  (out/'receipt.json').write_text(json.dumps(r,indent=2));print(mode,z['status'],z.get('fatal'),z.get('left'),z.get('right'),z.get('idle_deltas'),flush=True);c.close()
 b.close()
