#!/usr/bin/env python3
"""Native WebGL art A/B. Real controls on exact game; no JS writes to game state."""
import sys,argparse,base64,collections,hashlib,json,math,time
from pathlib import Path
if not __debug__:raise SystemExit("Assertions required; do not use -O")
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
ap=argparse.ArgumentParser()
ap.add_argument('--base',required=True,type=Path);ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--chromium',required=True)
ap.add_argument('--lint',required=True,type=Path);ap.add_argument('--pre',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
assert hashlib.sha256(a.base.read_bytes()).hexdigest()=="c71a182be33e11f1cf8ec4df5c72eb63485292c68dc30e430d2a44ad1485f7e4"
assert hashlib.sha256(a.candidate.read_bytes()).hexdigest()=="9ec2492af78e7d678b18c5e803a265f620972924b973f59d159d2a7d69eea9f6"
a.out.mkdir(parents=True,exist_ok=True)
pre=a.pre.read_text().replace('FIXED','true')
# Same upstream native lifetime guard demonstrated on R4; never reacquire GL.
pre=pre.replace("q.step=(n)=>{","q.stepSame=()=>{let batch=Array.from(q.requests.values());q.requests.clear();for(const fn of batch)tick(fn,q.ms)};\n q.step=(n)=>{")
pre+=r"""
(() => {
 const q=window.__vqa,old=HTMLCanvasElement.prototype.getContext;
 q.disable=false;q.maskFirst=false;q.lights=[];q.seenUniforms=new Set();
 HTMLCanvasElement.prototype.getContext=function(type,...args){
  const g=old.call(this,type,...args);
  if(g&&g.bindTexture){
   q.gets++;q.contexts.add(g);
   if(!q.gl){
    q.gl=g;q.installDraw=g.drawArrays;
    if(LINT){q.helper=g.getExtension('GMAN_debug_helper');if(!q.helper)throw Error('missing lint');q.helper.setConfiguration({maxDrawCalls:100000})}
    const locs=new Map(),get=g.getUniformLocation.bind(g),u1=g.uniform1f.bind(g),u4=g.uniform4fv.bind(g);
    g.getUniformLocation=(prog,name)=>{let k=get(prog,name);if(k)locs.set(k,name);return k}
    g.uniform1f=(k,v)=>{if(locs.get(k)==='artEnabled'){q.seenUniforms.add('artEnabled');if(q.disable)v=0;}return u1(k,v)}
    g.uniform4fv=(k,v,...other)=>{if(locs.get(k)==='artShards[0]'){q.seenUniforms.add('artShards[0]');q.lights=Array.from(v);
      if(q.maskFirst){v=Array.from(v);v[3]=0;} }return u4(k,v,...other)}
   }
  }
  return g
 };
 q.raw=()=>{let g=q.gl,w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);let s='';for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return {w,h,rgba:btoa(s)}};
 q.state=()=>({game:window.__metaGamesState(),draws:q.draw,gets:q.gets,contexts:q.contexts.size,installed:!!q.helper,removed:q.helper?glRemoved():null,lights:q.lights,lost:q.gl.isContextLost(),ticks:q.ticks,frames:q.framesWithDraw});
 function glRemoved(){return q.gl.drawArrays!==q.installDraw}
})();
"""
pinned='17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d'
assert hashlib.sha256(a.lint.read_bytes()).hexdigest()==pinned
# Insert the official JS before post hook only; PRE must count underlying draw methods.
split=pre.index("(() => {\n const q=window.__vqa,old")
front,post=pre[:split],pre[split:]
def run(b,name,mobile,file,enabled=True,lint=False):
 viewport={'width':390,'height':640} if mobile else {'width':640,'height':360}
 c=b.new_context(viewport=viewport,device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
 p=c.new_page();errors=[];logs=collections.Counter();network=[]
 p.on('pageerror',lambda e:errors.append(str(e).split('\n')[0][:400]))
 p.on('console',lambda m:logs.update([m.type+': '+m.text.split('\n')[0][:320]]) if m.type in ('error','warning') else None)
 def route(rt):
  if rt.request.url.startswith(('http:','https:')): network.append(rt.request.url);rt.abort()
  else:rt.continue_()
 c.route('**/*',route)
 script=front+'\n'+(a.lint.read_text() if lint else '')+'\n'+post.replace('LINT',str(lint).lower())
 script+=f"\nwindow.__vqa.disable={str(not enabled).lower()};"
 p.add_init_script(script=script)
 p.goto(file.resolve().as_uri(),wait_until='load')
 p.wait_for_function("__vqa.gl && __vqa.requests.size>0",timeout=18000)
 name=('P-' if mobile else 'L-')+name
 def cap(k,cmd='__vqa.step(0)',file=True):
  x=p.evaluate(f"()=>{{{cmd};return {{raw:__vqa.raw(),state:__vqa.state()}}}}")
  raw=x.pop('raw');b=base64.b64decode(raw['rgba']);w,h=raw['w'],raw['h']
  x.update({'sha256':hashlib.sha256(b).hexdigest(),'width':w,'height':h})
  if file:Image.frombytes('RGBA',(w,h),b).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(a.out/(name+'-'+k+'.png'))
  return x
 def step(n):p.evaluate(f'__vqa.step({n})')
 def click(sel):
  r=p.locator(sel).bounding_box(timeout=5000);x=r['x']+r['width']/2;y=r['y']+r['height']/2
  if mobile:p.touchscreen.tap(x,y)
  else:p.mouse.click(x,y)
 captures={'launch':cap('launch','__vqa.step(2)')}
 click('#play')
 if mobile:
  cdp=c.new_cdp_session(p)
  point=lambda x,y:{"x":x,"y":y,"radiusX":3,"radiusY":3,"id":1}
  cdp.send('Input.dispatchTouchEvent',{"type":"touchStart","touchPoints":[point(50,390)]})
  cdp.send('Input.dispatchTouchEvent',{"type":"touchMove","touchPoints":[point(50,330)]})
 else:p.keyboard.down('w')
 captures['mid']=cap('mid','__vqa.step(75)')
 captures['near']=cap('near','__vqa.step(65)')
 if enabled and name.endswith('-on') and not lint:
  # Exact time and same player/camera; only first lamp's receiver strength disabled.
  captures['negative']=cap('negative','__vqa.maskFirst=true; __vqa.stepSame()')
  captures['reON']=cap('reON','__vqa.maskFirst=false; __vqa.stepSame()')
 captures['collected']=cap('collected','__vqa.step(40)')
 if mobile:cdp.send('Input.dispatchTouchEvent',{"type":"touchEnd","touchPoints":[]})
 else:p.keyboard.up('w')
 captures['rest']=cap('rest','__vqa.step(10)')
 if mobile:click('#jump')
 else:p.keyboard.press('Space')
 captures['jump']=cap('jump','__vqa.step(8)')
 click('#menuButton');captures['pause']=cap('pause','__vqa.step(2)')
 click('#resume');captures['resume']=cap('resume','__vqa.step(4)')
 state=p.evaluate('__vqa.state()')
 c.close()
 out={'run':name,'captures':captures,'end':state,'errors':errors,'console':dict(logs),'networkCount':len(network)}
 print(name,state['draws'],state['game'],errors,list(logs)[:4],flush=True)
 return out
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 runs=[]
 for mobile in [False,True]:
  runs.append(run(b,'base',mobile,a.base))
  runs.append(run(b,'off',mobile,a.candidate,enabled=False))
  runs.append(run(b,'on',mobile,a.candidate))
  runs.append(run(b,'lint',mobile,a.candidate,lint=True))
 ver=b.version;b.close()
(a.out/'native-raw.json').write_text(json.dumps(dict(chromium=ver,runs=runs),indent=2)+'\n')
def pix(name,k):return np.asarray(Image.open(a.out/(name+'-'+k+'.png'))).astype('int16')
for mobile in ['L','P']:
 d=[r for r in runs if r['run'].startswith(mobile)];base,off,on,lint=d
 near=on['captures']['near'];end=on['captures']['collected']
 print(mobile,'stateNear',near['state']['game'],'collected',end['state']['game'],'light before/after',near['state']['lights'][:4],end['state']['lights'][:4],flush=True)
 print(mobile,'off-exact',sum(base['captures'][k]['sha256']==off['captures'][k]['sha256'] for k in base['captures']),'on-lint exact',sum(on['captures'][k]['sha256']==lint['captures'][k]['sha256'] for k in base['captures']))
 print(mobile,'near/reON',on['captures']['near']['sha256']==on['captures']['reON']['sha256'],'jump delta Y',on['captures']['jump']['state']['game']['y']-on['captures']['rest']['state']['game']['y'])
 dd=np.abs(pix(mobile+'-on','near')-pix(mobile+'-on','negative')).max(axis=2);yy,xx=np.where(dd>=3)
 print(mobile,'local changes',len(xx),'bbox',list(map(int,(xx.min(),yy.min(),xx.max(),yy.max()))) if len(xx) else [], 'outside top sky first 25% ',np.count_nonzero(dd[:int(dd.shape[0]*.25)]>=3))

