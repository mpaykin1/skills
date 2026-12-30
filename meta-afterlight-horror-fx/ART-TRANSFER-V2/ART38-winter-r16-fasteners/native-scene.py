"""Exclusive native ART38 fastener geometry proof, no artist acceptance from controlled render."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import hashlib,base64,json,time,numpy as np,sys,math
from scipy.ndimage import binary_dilation
p=Path('/tmp/infinite-winter-r16-art38');baseline=Path('/tmp/infinite-winter-r15-art14/WinterInfinity-R15.html');candidate=p/'WinterInfinity-R16-ART38.html';expected='77aa40f9fc6c6ffd8de71725e357066acdf6134d6da85de05949fbd8a9512d62';exe='/tmp/astra-veil-qa/browser/chromium'
assert hashlib.sha256(baseline.read_bytes()).hexdigest()=='41dbfcf4373af3fcdbb1fdebb3a22e6a4b5b8b5b5e968fa1338be7c0b5180bd9'
assert hashlib.sha256(candidate.read_bytes()).hexdigest()==expected
clock=time.monotonic();errors=[];network=[];pairs=[]
def log(v):print(json.dumps({'sec':round(time.monotonic()-clock,3),**v}),flush=True)
init="""(()=>{let q=[];window.requestAnimationFrame=f=>{q.push(f);return 1};window.__tick=ms=>{let a=q;q=[];for(const f of a)f(ms);return a.length;};})()"""
read="""()=>{const c=document.getElementById('world'),g=c.getContext('webgl2'),w=c.width,h=c.height,a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return {w,h,rgba:btoa(s),error:g.getError(),lost:g.isContextLost()}}"""
def rgba(q):
 a=q.evaluate(read);assert not a['lost'] and a['error']==0
 return np.frombuffer(base64.b64decode(a['rgba']),np.uint8).reshape(a['h'],a['w'],4).copy()
def save(a,name):Image.fromarray(a[::-1].copy(),'RGBA').save(p/name)
def frame(q,ms):assert q.evaluate('(ms)=>window.__tick(ms)',ms)>0
def stat(q):return q.evaluate('window.__winterInfinityQA.stats()')
def guard(s):
 cap=160408 if s.get('fastenerMode',0) else 136024
 assert s.get('cageSharedBytes',0)<=cap and s.get('cageGpuBytes',0)<=cap and s.get('cagePartInstances',0)<=28 and s.get('cageDraws',0)<=7 and s['lamps']<=14
 assert s['loaded']<=(9 if s['sideSector'] else 7) and s['dynamicBytes']<=1594080 and s['sharedGeometry'] and s['planner']['ready']<=4 and s['planner']['queue']<=3 and s['planner']['pins']<=3
 if s['sideSector']:assert s['combinedTerrainBytes']<=1594080
def open_page(b,file):
 q=b.new_page(viewport={'width':480,'height':270},device_scale_factor=1,has_touch=True);q.add_init_script(init);q.on('pageerror',lambda e:errors.append(str(e)));q.on('console',lambda e:errors.append(e.text) if e.type=='error' else None);q.on('requestfailed',lambda e:errors.append(str(e.failure)));q.on('request',lambda e:network.append(e.url) if e.url.startswith(('http:','https:')) else None)
 q.goto(file.resolve().as_uri()+'#source',wait_until='commit');q.wait_for_function('!!window.__unifiedNoir',polling=200,timeout=60000);q.evaluate("window.__unifiedNoir.qaSeek('N001');if(window.__winterInfinityQA?.fastener)window.__winterInfinityQA.fastener(0)");frame(q,0);source=rgba(q);q.evaluate("window.__winterInfinityQA.mode(true);window.__winterInfinityQA.seek('-2',.8)");frame(q,0);early=rgba(q);return q,source,early
def ready(q,c):
 k=str(-c-1);q.evaluate('s=>window.__winterInfinityQA.prefetch(s)',k);q.wait_for_function('s=>window.__winterInfinityQA.planStatus(s).state==="ready"',arg=k,polling=100,timeout=90000)
def enter(q,c,sign):
 # Exit any old visibility pin envelope before requesting a fresh independent pose.
 q.evaluate("window.__winterInfinityQA.seek('-2',.8)");frame(q,0);ready(q,c);q.evaluate('s=>window.__winterInfinityQA.seek(s,17.25)',str(-c-1));frame(q,0);a=q.evaluate('window.__winterInfinityQA.lateralAt()');assert a and a['side']==sign
 key='KeyD' if sign>0 else 'KeyA';q.keyboard.down('KeyW');q.keyboard.down(key);ms=100;frame(q,ms);q.keyboard.up(key);s=stat(q);assert s['lateralId']==a['id'];n=1;vis=set()
 while s['tileX']!=str(sign*2) and n<600:
  rows=q.evaluate('(a)=>{let s=[];for(let i=1;i<=8;i++){window.__tick(a.ms+i*100);s.push(window.__winterInfinityQA.stats());}return s;}',{'ms':ms});ms+=800;n+=8
  for r in rows:guard(r);vis.add(r['tileX'])
  s=rows[-1]
 q.keyboard.up('KeyW');assert s['tileX']==str(sign*2) and str(sign) in vis and s['lateralId']==a['id'];log({'actualEnter':c,'sign':sign,'ticks':n,'tiles':sorted(vis),'state':{k:s[k] for k in ['signedChunk','offset','x','lane','lateralId','dynamicBytes','combinedTerrainBytes']}});return ms,s
def same_portrait_touch(q,ms):
 cdp=q.context.new_cdp_session(q);before=stat(q);pts=lambda dx,dy:[{'x':130+dx,'y':420+dy,'id':1},{'x':240+dx,'y':420+dy,'id':2}]
 for i in range(5):
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pts(0,0)});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':pts(0,22)});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});ms+=100;frame(q,ms);guard(stat(q))
 after=stat(q);assert after['lateralId']==before['lateralId'] and (after['signedChunk']!=before['signedChunk'] or after['offset']!=before['offset']);return ms,after
def ident(a,c):return np.all(a[:,:,:3]==np.array(c,dtype=np.uint8),axis=-1)
def luma(a):return (a[:,:,:3].astype(float)*np.array([.2126,.7152,.0722])).sum(-1)
def energy(y,m):
 x=np.abs(np.diff(y,axis=1))[m[:,:-1]&m[:,1:]];z=np.abs(np.diff(y,axis=0))[m[:-1,:]&m[1:]];return float(np.mean(np.concatenate([x,z]))) if x.size+z.size else 0.

def turn(q,ms,key,n):
 q.keyboard.down(key)
 for i in range(n):ms+=100;frame(q,ms);guard(stat(q))
 q.keyboard.up(key);return ms
def tap(q,x,y,ms):q.touchscreen.tap(x,y);frame(q,ms)
def pinch(q,ms,dy=-20):
 c=q.context.new_cdp_session(q);pts=lambda d:[{'x':130,'y':410+d,'id':1},{'x':240,'y':410+d,'id':2}]
 c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pts(0)});c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':pts(dy)});c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});frame(q,ms)
def orbit(q,ms,dx=180):
 c=q.context.new_cdp_session(q);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':90,'y':430,'id':1}]});c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':90+dx,'y':430,'id':1}]});c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});frame(q,ms)
def pose(q,ms):
 return rgba(q),q.evaluate('window.__unifiedNoir.state()'),{k:stat(q).get(k)for k in ['signedChunk','offset','x','lane','lateralId','inspection','selected','lamps']}
def reach(q,c,sg):
 q.set_viewport_size({'width':480,'height':270});ms,st=enter(q,c,sg);q.set_viewport_size({'width':390,'height':844});frame(q,ms)
 if sg<0:ms=turn(q,ms,'ArrowRight',3)
 return ms
def capture(q,name,refs,ms):
 a=pose(q,ms);refs[name]=a;save(a[0],name+'.png')

def pair(q,name,ms,ref):
 q.evaluate('window.__winterInfinityQA.fastener(0)');frame(q,ms);off,clock,st=pose(q,ms);base,baseClock,baseSt=ref
 assert clock==baseClock and st==baseSt and np.array_equal(base,off),(name,'independent source mismatch',int(np.any(base!=off,axis=-1).sum()))
 q.evaluate('window.__winterInfinityQA.fastener(2)');frame(q,ms);mask=np.any(off!=rgba(q),axis=-1)
 q.evaluate('window.__winterInfinityQA.fastener(1)');frame(q,ms);on=rgba(q);guard(stat(q))
 q.evaluate('window.__winterInfinityQA.fastener(0)');frame(q,ms);assert np.array_equal(rgba(q),off)
 q.evaluate('window.__winterInfinityQA.fastener(1)');frame(q,ms);assert np.array_equal(rgba(q),on);q.evaluate('window.__winterInfinityQA.fastener(0)');frame(q,ms);assert np.array_equal(rgba(q),off)
 delta=np.max(np.abs(on.astype(np.int16)-off.astype(np.int16)),axis=-1);outside=int((~mask&(delta>0)).sum());sig=int((delta>=3).sum());changed=int((delta>0).sum())
 assert outside==0,(name,outside)
 save(off,name+'-off.png');save(on,name+'-on.png');row={'pair':name,'sourceExact':True,'reONExact':True,'offReturnExact':True,'affectedMaterialMask':int(mask.sum()),'changed':changed,'significant':sig,'outside':outside,'selected':st['selected']};pairs.append(row);log(row)
 return sig


def head(q,refs,check,c,sg,kind):
 q.set_viewport_size({'width':480,'height':270});ms,_=enter(q,c,sg)
 key=kind+'-landscape';
 if check:pair(q,key,ms,refs[key])
 else:refs[key]=pose(q,ms)
 q.set_viewport_size({'width':390,'height':844});frame(q,ms)
 if sg<0:ms=turn(q,ms,'ArrowRight',3)
 before=pose(q,ms)
 targets=q.evaluate("window.__winterInfinityQA.targets('lamp')")
 log({'targets':kind,'targetsExact':targets})
 fam='abyss-work-cage' if kind=='abyss' else 'tower-cage'
 target=next((t for t in targets if t.get('part')=='head' and t.get('cageType')==fam),None)
 if target is None:raise AssertionError((kind,'no actual source head target'))
 if check:assert target==refs[kind+'-target']
 else:refs[kind+'-target']=target
 tap(q,target['x'],target['y'],ms);st=stat(q);assert st['inspection'] and st['selected']==target['id']
 key=kind+'-head'; 
 if check:pair(q,key,ms,refs[key])
 else:refs[key]=pose(q,ms)
 for j in range(2):
  orbit(q,ms,dx=125);key=kind+'-head-orbit'+str(j+1)
  if check:pair(q,key,ms,refs[key])
  else:refs[key]=pose(q,ms)
 tap(q,190,420,ms);assert not stat(q)['inspection'] and np.array_equal(rgba(q),before[0])
 log({'actualHeadTapOrbitReturn':kind,'target':target})
 if sg<0:ms=turn(q,ms,'ArrowLeft',3)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 refs={}
 try:
  q,source,early=open_page(b,baseline)
  for c,sg,kind in [(127,-1,'abyss'),(121,1,'tower')]:head(q,refs,False,c,sg,kind)
  q.close()
  q,s0,e0=open_page(b,candidate);assert np.array_equal(source,s0) and np.array_equal(early,e0)
  q.evaluate('window.__winterInfinityQA.fastener(0)');frame(q,0)
  for c,sg,kind in [(127,-1,'abyss'),(121,1,'tower')]:head(q,refs,True,c,sg,kind)
  assert not errors and not network,(errors,network)
  for kind in ['tower','abyss']:assert max(x['significant'] for x in pairs if x['pair'].startswith(kind+'-head'))>=8,(kind,'insufficient visible macro evidence')
  (p/'native-receipt.json').write_text(json.dumps({'candidate':expected,'pairs':pairs,'errors':errors,'network':network,'scope':'narrow actual fastener receiver, not ART38 or ART100 acceptance'},indent=2)+'\n')
 finally:b.close()
