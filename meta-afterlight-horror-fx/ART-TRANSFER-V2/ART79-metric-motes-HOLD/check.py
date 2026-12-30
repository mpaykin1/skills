#!/usr/bin/env python3
"""Native WebGL art A/B. Real controls on exact game; no JS writes to game state."""
import argparse,base64,collections,hashlib,json,math,time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
ap=argparse.ArgumentParser()
ap.add_argument('--base',required=True,type=Path);ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--chromium',required=True)
ap.add_argument('--lint',required=True,type=Path);ap.add_argument('--pre',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
if not __debug__:raise SystemExit('Assertions required')
assert hashlib.sha256(a.base.read_bytes()).hexdigest()=='640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a'
assert hashlib.sha256(a.candidate.read_bytes()).hexdigest()=='9c6ec4a935934a63c8f5e12870c496f22d67ed9d59111793068a5627518ec417'
a.out.mkdir(parents=True,exist_ok=True)
pre=a.pre.read_text().replace('FIXED','true')
# Same upstream native lifetime guard demonstrated on R4; never reacquire GL.
pre=pre.replace("q.step=(n)=>{","q.stepSame=()=>{let batch=Array.from(q.requests.values());q.requests.clear();for(const fn of batch)tick(fn,q.ms)};\n q.step=(n)=>{")
pre+=r"""
(() => {
 const q=window.__vqa,old=HTMLCanvasElement.prototype.getContext;
 q.disable=false;q.disableStone=false;q.disableMetal=false;q.disableAir=false;q.maskFirst=false;q.maskMode=1;q.points=[];q.pointUploads=0;q.lastVP=[];q.lastTime=0;q.maskOnly=MASKONLY;q.modifiedShaders=0;q.lights=[];q.seenUniforms=new Set();
 HTMLCanvasElement.prototype.getContext=function(type,...args){
  const g=old.call(this,type,...args);
  if(g&&g.bindTexture){
   q.gets++;q.contexts.add(g);
   if(!q.gl){
    q.gl=g;q.installDraw=g.drawArrays;
    if(LINT){q.helper=g.getExtension('GMAN_debug_helper');if(!q.helper)throw Error('missing lint');q.helper.setConfiguration({maxDrawCalls:100000})}
    const locs=new Map(),get=g.getUniformLocation.bind(g),u1=g.uniform1f.bind(g),u4=g.uniform4fv.bind(g);
    const vpUpload=g.uniformMatrix4fv.bind(g),buf=g.bufferData.bind(g);
    g.uniformMatrix4fv=(k,transpose,v,...other)=>{if(locs.get(k)==='vp')q.lastVP=Array.from(v);return vpUpload(k,transpose,v,...other)};
    g.bufferData=(target,data,usage,...other)=>{if(data instanceof Float32Array&&data.length===420){q.points=Array.from(data);q.pointUploads++;}return buf(target,data,usage,...other)};
    if(q.maskOnly){
     const shaderSource=g.shaderSource.bind(g),use=g.useProgram.bind(g),mloc=new Map();
     g.shaderSource=(sh,src)=>{
      if(src.includes('artAirEnabled')&&src.includes('float airMeanLayer(')){
       const old='o=vec4(pow(max(color,0.),vec3(.92)),1.);';if(!src.includes(old))throw Error('missing env fragment');src=src.replace(old,'o=vec4(0.,0.,0.,1.);');q.modifiedShaders++;
      }else if(src.includes('uniform float t;float h(vec2 p)')&&src.includes('o=vec4(c,1.);')){
       src=src.replace('o=vec4(c,1.);','o=vec4(0.,0.,0.,1.);');q.modifiedShaders++;
      }else if(src.includes('gl_PointCoord')&&src.includes('out vec4 o;')){
       let candidate='o=vec4(vec3(.17,.95,.83)*bright,alpha);',base='o=vec4(vec3(.17,.95,.83)*bright,a*.72);';
       const old=src.includes(candidate)?candidate:base;
       if(!src.includes(old))throw Error('missing actual particle output');
       const av=old===candidate?'alpha':'a*.72';
       src=src.replace('out vec4 o;','out vec4 o;uniform float qaParticleMaskMode;');
       src=src.replace(old,'if(qaParticleMaskMode>.5)o=vec4(1.,0.,0.,('+av+')>0.?1.:0.);else '+old);
       q.modifiedShaders++;
      }
      return shaderSource(sh,src)
     }
     g.useProgram=prog=>{const result=use(prog);if(prog){if(!mloc.has(prog))mloc.set(prog,get(prog,'qaParticleMaskMode'));const l=mloc.get(prog);if(l)u1(l,q.maskMode)}return result};
    }
    g.getUniformLocation=(prog,name)=>{let k=get(prog,name);if(k)locs.set(k,name);return k}
    g.uniform1f=(k,v)=>{if(locs.get(k)==='time')q.lastTime=v;if(locs.get(k)==='artParticleEnabled'){q.seenUniforms.add('artParticleEnabled');if(q.disable)v=0;}if(locs.get(k)==='artAirEnabled'&&q.disableAir)v=0;if(locs.get(k)==='artStoneEnabled'&&q.disableStone)v=0;if(locs.get(k)==='artMetalEnabled'&&q.disableMetal)v=0;return u1(k,v)}
    g.uniform4fv=(k,v,...other)=>{if(locs.get(k)==='artShards[0]'){q.seenUniforms.add('artShards[0]');q.lights=Array.from(v);
      if(q.maskFirst){v=Array.from(v);v[3]=0;} }return u4(k,v,...other)}
   }
  }
  return g
 };
 q.raw=()=>{let g=q.gl,w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);let s='';for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return {w,h,rgba:btoa(s)}};
 q.state=()=>({game:window.__metaGamesState(),draws:q.draw,gets:q.gets,contexts:q.contexts.size,installed:!!q.helper,removed:q.helper?glRemoved():null,lights:q.lights,lost:q.gl.isContextLost(),ticks:q.ticks,frames:q.framesWithDraw,maskOnly:q.maskOnly,modifiedShaders:q.modifiedShaders,particleVP:q.lastVP,particleTime:q.lastTime,particleUploads:q.pointUploads,seenUniforms:Array.from(q.seenUniforms)});
 function glRemoved(){return q.gl.drawArrays!==q.installDraw}
})();
"""
pinned='17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d'
assert hashlib.sha256(a.lint.read_bytes()).hexdigest()==pinned
# Insert the official JS before post hook only; PRE must count underlying draw methods.
split=pre.index("(() => {\n const q=window.__vqa,old")
front,post=pre[:split],pre[split:]

def particle_seed(i):
 a=(i*747796405+2891336453)&0xffffffff;a=((a^(a>>16))*2246822519)&0xffffffff;a=(a^(a>>13))&0xffffffff;return(a&1023)/1023.
def smooth(a,b,x):
 r=np.clip((x-a)/(b-a),0,1);return r*r*(3-2*r)
def temporal_track(p,points,viewport,name):
 # Real scene remains depth-written black, actual particle shader uses material output.
 # No camera/state writes. Fixed actual game RAF advance after ordinary route.
 p.evaluate('__vqa.maskMode=0;__vqa.step(60)')
 W,H=viewport['width'],viewport['height'];P=np.asarray(points).reshape(140,3)
 samples=[];frames=[];previous=None
 for frame in range(120):
  q=p.evaluate("()=>{__vqa.step(1);return {raw:__vqa.raw(),state:__vqa.state()}}")
  st=q['state'];raw=q['raw'];assert raw['w']==W and raw['h']==H
  b=base64.b64decode(raw['rgba']);img=np.frombuffer(b,dtype=np.uint8).reshape(H,W,4)
  vp=np.asarray(st['particleVP']).reshape(4,4).T;t=st['particleTime']
  assert len(st['particleVP'])==16
  M=P.copy();M[:,0]+=np.sin(t*.7+P[:,2])*.75;M[:,1]+=np.sin(t*1.3+P[:,0])*.55;M[:,2]+=np.cos(t*.6+P[:,0])*.65
  V=np.concatenate([M,np.ones((140,1))],axis=1)@vp.T
  center=(V[:,:2]/np.maximum(.00001,np.abs(V[:,3,None]))*.5+.5)*np.array([W,H])
  visible=(V[:,3]>0)&(np.abs(V[:,0])<=V[:,3])&(np.abs(V[:,1])<=V[:,3])&(np.abs(V[:,2])<=V[:,3])
  count=int(np.count_nonzero(visible))
  frames.append(dict(frame=frame,t=t,vp=st['particleVP'],game=st['game'],visibleInFrustum=count,actualGreenEnergy=int(img[:,:,1].astype(int).sum()),captureSHA256=hashlib.sha256(b).hexdigest()))
  for i in np.flatnonzero(visible):
   x,y=center[i];depth=V[i,3];s=particle_seed(int(i));brightness=.5+.5*math.sin(t+P[i,2]*2)
   # Independent source-geometric selection: high motes, sky upper region, no
   # other projected source within 22px, stable offscreen margin, bright enough.
   if not(11<x<W-11 and H*.68<y<H-11 and M[i,1]>8 and brightness>=.30):continue
   others=np.flatnonzero(visible&(np.arange(140)!=i))
   if len(others) and np.min(np.linalg.norm(center[others]-center[i],axis=1))<22:continue
   c=min(3.2,(.026+.024*s)*H*.8660254037844386/max(3,depth))
   h=min(8,(.17825+.10850*s)*H*.8660254037844386/max(3,depth))
   sc=max(.58,c*.35);sh=max(.58,h*.27);support=3.1*max(sc,sh)+.5
   ix,iy=int(math.floor(x)),int(math.floor(y))
   xx,yy=np.meshgrid(np.arange(ix-10,ix+11)+.5-x,np.arange(iy-10,iy+11)+.5-y)
   r2=xx*xx+yy*yy;r=np.sqrt(r2)
   alpha=np.minimum(.72,(.50*min(1,c*c/.5184)*np.exp(-.5*r2/(sc*sc))+.22*min(1,h*h/1.5625)*np.exp(-.5*r2/(sh*sh)))*(1-smooth(support-.5,support,r)))
   expected=int(np.rint(alpha*.95*brightness*255).sum())
   if expected<70:continue
   # Fixed region around isolated projected center. Actual depth writes remain;
   # if a selected high sky mote is actually occluded, mismatch is retained.
   observed=int(img[iy-10:iy+11,ix-10:ix+11,1].astype(int).sum())
   samples.append(dict(frame=frame,id=int(i),expected=expected,observed=observed,depth=float(depth),corePx=c,haloPx=h,brightness=brightness,center=[float(x),float(y)]))
 return dict(samples=samples,frames=frames,actualFrameCount=120,scope='visible high isolated sky motes, source-coordinate selection with analytical energy and exact native readbacks; not all particles/clipping')

def run(b,name,mobile,file,enabled=True,lint=False,maskOnly=False):
 viewport={'width':390,'height':640} if mobile else {'width':640,'height':360}
 c=b.new_context(viewport=viewport,device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
 p=c.new_page();errors=[];logs=collections.Counter();network=[]
 p.on('pageerror',lambda e:errors.append(str(e).split('\n')[0][:400]))
 p.on('console',lambda m:logs.update([m.type+': '+m.text.split('\n')[0][:320]]) if m.type in ('error','warning') else None)
 def route(rt):
  if rt.request.url.startswith(('http:','https:')): network.append(rt.request.url);rt.abort()
  else:rt.continue_()
 c.route('**/*',route)
 script=front+'\n'+(a.lint.read_text() if lint else '')+'\n'+post.replace('LINT',str(lint).lower()).replace('MASKONLY',json.dumps(maskOnly))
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
  captures['particleOff']=cap('particleOff','__vqa.disable=true; __vqa.stepSame()')
  captures['particleReON']=cap('particleReON','__vqa.disable=false; __vqa.stepSame()')
  captures['airOff']=cap('airOff','__vqa.disableAir=true; __vqa.stepSame()')
  captures['airReON']=cap('airReON','__vqa.disableAir=false; __vqa.stepSame()')
  captures['metalOff']=cap('metalOff','__vqa.disableMetal=true; __vqa.stepSame()')
  captures['metalReON']=cap('metalReON','__vqa.disableMetal=false; __vqa.stepSame()')
  captures['stoneOff']=cap('stoneOff','__vqa.disableStone=true; __vqa.stepSame()')
  captures['stoneReON']=cap('stoneReON','__vqa.disableStone=false; __vqa.stepSame()')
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
 points=p.evaluate('__vqa.points');assert len(points)==420
 pointSHA=hashlib.sha256(np.asarray(points,dtype='<f4').tobytes()).hexdigest()
 temporal=temporal_track(p,points,viewport,name) if maskOnly else None
 if maskOnly:
  # Original ordinary route and 120-frame energy test above are unchanged.
  # Then real camera orbit exposes an actual nearby existing mote.
  p.evaluate('__vqa.maskMode=1')
  if mobile:
   orbit=c.new_cdp_session(p);xx=viewport['width']-30;yy=viewport['height']*.45
   def pt(x,y):return {"x":x,"y":y,"radiusX":3,"radiusY":3,"id":2}
   for dy in [-17,0]:
    orbit.send('Input.dispatchTouchEvent',{"type":"touchStart","touchPoints":[pt(xx,yy)]})
    orbit.send('Input.dispatchTouchEvent',{"type":"touchMove","touchPoints":[pt(xx-210,yy+dy)]})
    orbit.send('Input.dispatchTouchEvent',{"type":"touchEnd","touchPoints":[]})
  else:
   xx=viewport['width']-45;yy=viewport['height']*.55
   p.mouse.move(xx,yy);p.mouse.down(button='right');p.mouse.move(xx-210,yy-84);p.mouse.up(button='right')
  captures['orbitNear']=cap('orbitNear','__vqa.step(80)')
  captures['orbitEnergy']=cap('orbitEnergy','__vqa.maskMode=0;__vqa.stepSame()')
 c.close()
 out={'run':name,'captures':captures,'end':state,'errors':errors,'console':dict(logs),'networkCount':len(network),'actualPointBufferSha256':pointSHA,'temporal':temporal}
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
  runs.append(run(b,'maskBase',mobile,a.base,maskOnly=True))
  runs.append(run(b,'maskOn',mobile,a.candidate,maskOnly=True))
 ver=b.version;b.close()
(a.out/'native-raw.json').write_text(json.dumps(dict(chromium=ver,runs=runs),indent=2)+'\n')
def pix(name,k):return np.asarray(Image.open(a.out/(name+'-'+k+'.png'))).astype('int16')
for dev in ['L','P']:
 base,off,on,lint,m0,m1=[r for r in runs if r['run'].startswith(dev+'-')];k='near'
 a1,b1=pix(dev+'-base',k),pix(dev+'-on',k);u=(pix(dev+'-maskBase',k)[:,:,0]>0)|(pix(dev+'-maskOn',k)[:,:,0]>0)
 d=np.abs(a1-b1).max(2);print(dev,'changed',np.count_nonzero(d>=3),'outside union',np.count_nonzero((d>0)&~u),'mask old/new',np.count_nonzero(pix(dev+'-maskBase',k)[:,:,0]),np.count_nonzero(pix(dev+'-maskOn',k)[:,:,0]),'temporal valid',len(m1['temporal']['samples']))

