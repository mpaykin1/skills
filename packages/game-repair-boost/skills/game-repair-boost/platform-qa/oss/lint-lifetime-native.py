#!/usr/bin/env python3
"""A/B WebGL Lint lifetime gate for standalone HTML. No upload; no game writes.
Pinned upstream webgl-lint 1.11.4. This optional action profile exercises Veil 
Terraces; other games need their real start, motion and pause controls adapted.
Requires Python Playwright and a Chromium executable. No game source included.
"""
import argparse, collections, hashlib, json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser(); P.add_argument("game",type=Path); P.add_argument("--lint",required=True,type=Path); P.add_argument("--chromium",default="/usr/bin/chromium"); P.add_argument("--report",required=True,type=Path); P.add_argument("--sha256",default=""); a=P.parse_args()
def sha(b): return hashlib.sha256(b).hexdigest()
game=a.game.resolve(); gb=game.read_bytes(); gh=sha(gb)
if a.sha256 and gh!=a.sha256: raise SystemExit("wrong game SHA-256")
lb=a.lint.read_bytes()
if sha(lb)!="17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d": raise SystemExit("unknown WebGL Lint source; pin and revalidate before use")
# No changes to R4 HTML, shader code, texture bindings or native lint checks.
# Count actual successful calls below the upstream wrapper, not JS animation ticks.
PRE=r"""
(() => {
 const q=window.__vqa={draw:0,gets:0,ticks:0,framesWithDraw:0,requests:new Map(),next:0,ms:0,real:!FIXED,gl:null,helper:null,contexts:new Set()};
 for(const c of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext]) if(c){
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){
   if(!Object.hasOwn(c.prototype,name))continue;
   const prev=c.prototype[name];c.prototype[name]=function(...args){const v=prev.apply(this,args);if(this===q.gl)q.draw++;return v}
  }
 }
 const orig=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);
 function tick(fn,t){let n=q.draw; q.ticks++;try{return fn(t)}finally{if(q.draw>n)q.framesWithDraw++}}
 window.requestAnimationFrame=(fn)=>{if(q.real)return orig(t=>tick(fn,t));let id=++q.next;q.requests.set(id,fn);return id};
 window.cancelAnimationFrame=id=>q.real?cancel(id):q.requests.delete(id);
 q.step=(n)=>{if(q.real)throw Error('natural run');for(let i=0;i<n;i++){
  q.ms+=1000/60;let batch=Array.from(q.requests.values());q.requests.clear();
  if(!batch.length)throw Error('no animation callback');for(let fn of batch)tick(fn,q.ms)}};
 q.pixel=async()=>{let g=q.gl;if(!g||g.isContextLost())throw Error('no live WebGL');
  let b=new Uint8Array(g.drawingBufferWidth*g.drawingBufferHeight*4);g.readPixels(0,0,g.drawingBufferWidth,g.drawingBufferHeight,g.RGBA,g.UNSIGNED_BYTE,b);
  let colors=new Set();for(let i=0;i<b.length;i+=4)colors.add((b[i]*256+b[i+1])*256+b[i+2]);
  let d=new Uint8Array(await crypto.subtle.digest('SHA-256',b));return {sha256:[...d].map(v=>v.toString(16).padStart(2,'0')).join(''),w:g.drawingBufferWidth,h:g.drawingBufferHeight,colors:colors.size}};
})();
"""
POST=r"""
(() => {
 const q=window.__vqa,old=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...args){
   const g=old.call(this,type,...args);
   if(g&&g.bindTexture){
     q.gets++;q.contexts.add(g);
     if(!q.gl){q.gl=g;q.installDraw=g.drawArrays; if(LINT){const h=g.getExtension('GMAN_debug_helper');if(!h)throw Error('missing helper BEFORE scene');
       q.helper=h;if(BOUND)h.setConfiguration({maxDrawCalls:100000});}}
   }return g
 };
})();
"""
NEG=r"""()=>{
const g=__vqa.gl,h=__vqa.helper,r={};if(!g||!h||g.drawArrays!==__vqa.installDraw||g.isContextLost())throw Error('instrumentation not active');
function neg(f,pattern){try{f();return {rejected:false}}catch(e){const m=String(e);return {rejected:pattern.test(m),message:m.split('\n').slice(0,3).join(' ').replace(/file:\/\/[^ ]+/g,'<file> ').slice(0,340)}}}
r.invalidEnum=neg(()=>g.enable(-999),/INVALID_ENUM/i);
function program(body){let p=g.createProgram();
for(let [t,s] of [[g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 u=vec2((gl_VertexID<<1)&2, gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}'],[g.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 o;'+body]]){
 let sh=g.createShader(t);g.shaderSource(sh,s);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error('fixture shader failed');g.attachShader(p,sh)}
g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('fixture program failed');g.useProgram(p);return p}
g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.bindVertexArray(g.createVertexArray());
let p=program('uniform sampler2D map;void main(){o=texture(map,vec2(0.5));}');g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);g.uniform1i(g.getUniformLocation(p,'map'),0);
r.missingTexture=neg(()=>g.drawArrays(g.TRIANGLES,0,3),/no texture on texture unit|is not renderable/i);
let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([21,77,191,255]));g.drawArrays(g.TRIANGLES,0,3);let v=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,v);r.boundTexturePixel=Array.from(v);
p=program('uniform float val;void main(){o=vec4(val,0.,0.,1.);}');r.unsetUniform=neg(()=>g.drawArrays(g.TRIANGLES,0,3),/have not been set/i);g.uniform1f(g.getUniformLocation(p,'val'),1);g.drawArrays(g.TRIANGLES,0,3);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,v);r.setUniformPixel=Array.from(v);return r}
"""
def run(b,mode,mobile=False,natural=False,move=True,jump=True):
 lint=mode!='clean'; bound=mode=='bound'; opts=dict(viewport={'width':390,'height':640} if mobile else {'width':640,'height':360},device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
 ctx=b.new_context(**opts); p=ctx.new_page(); errors=[]; logs=collections.Counter(); network=[]
 def strip(m): return re.sub(r'file://\S+?:\d+:?','<file>:',m).split('\n')[0][:390]
 p.on('pageerror',lambda e:errors.append(strip(str(e))) if len(errors)<8 else None)
 p.on('console',lambda m:logs.update([m.type+': '+strip(m.text)]) if m.type in ('warning','error') else None)
 # Never contact arbitrary sites when exercising a locally supplied HTML.
 def route(rt):
  if rt.request.url.startswith(('http://','https://')):network.append(rt.request.url.split(':')[0]);rt.abort()
  else:rt.continue_()
 p.route('**/*',route)
 ctx.add_init_script(script=PRE.replace("FIXED",str(not natural).lower())+'\n'+(lb.decode() if lint else '')+'\n'+POST.replace("LINT",str(lint).lower()).replace("BOUND",str(bound).lower()))
 out={"mode":mode,"viewport":opts["viewport"],"device":"mobile-emulated" if mobile else "desktop","naturalSchedule":natural}
 try:
  p.goto(game.as_uri(),wait_until="load",timeout=15000)
  p.wait_for_function("window.__vqa && __vqa.gl && (__vqa.real ? __vqa.framesWithDraw>1 : __vqa.requests.size>0)",polling=40,timeout=16000)
  def state():
   return p.evaluate("()=>({ticks:__vqa.ticks,draws:__vqa.draw,frames:__vqa.framesWithDraw,gets:__vqa.gets,contexts:__vqa.contexts.size,removed:__vqa.helper?__vqa.gl.drawArrays!==__vqa.installDraw:null,webglVersion:__vqa.gl.getParameter(__vqa.gl.VERSION),launched:document.getElementById('launch').hidden,paused:document.getElementById('menu').classList.contains('open')})")
  def point(sel,tap=False):
   z=p.locator(sel).bounding_box(timeout=4000)
   if not z or z['width']<=0:raise RuntimeError("missing "+sel)
   x=z["x"]+z["width"]/2;y=z["y"]+z["height"]/2
   if tap:p.touchscreen.tap(x,y)
   else:p.mouse.click(x,y)
  if natural:
   point("#play",mobile)
   p.keyboard.down("w")
   p.wait_for_function("__vqa.draw>1250",polling=80,timeout=25000)
   p.keyboard.up("w");out["end"]=state()
  else:
   def step(n,capture=False):return p.evaluate("async ([n,cap])=>{__vqa.step(n);return cap?await __vqa.pixel():null}",[n,capture])
   shot=out["captures"]={}
   shot["launch"]=step(2,True);point("#play",mobile)
   out["postStart"]=state()
   if move:
    if mobile:
     c=ctx.new_cdp_session(p);pt=lambda x,y:{"x":x,"y":y,"radiusX":3,"radiusY":3,"id":1}
     c.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[pt(50,390)]});c.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[pt(50,340)]})
    else:p.keyboard.down("w")
   shot["walk"]=step(23,True)
   if move:
    if mobile:
     c.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
     if jump:point("#jump",True)
    else:
     p.keyboard.up("w")
     if jump:p.keyboard.press("Space")
   shot["jump"]=step(8,True)
   if mode=="legacy":
    # Reproduce the old probe after default 1000-draw cap exactly. No game modification.
    out["beforeRequery"]=state()
    out["oldHelperVisibleAgain"]=p.evaluate("()=>!!document.querySelector('canvas').getContext('webgl2').getExtension('GMAN_debug_helper')")
    try:step(1)
    except Exception as err:out["requeryFailure"]=strip(str(err))[:500]
   else:
    point("#menuButton",mobile);shot["pause"]=step(2,True);out["inMenu"]=state()
    point("#resume",mobile);shot["resume"]=step(3,True)
    out["end"]=state()
    out["gameWarnings"]=[{"message":k,"count":v} for k,v in logs.most_common(8)]
    if bound:out["negativeControls"]=p.evaluate(NEG)
 except Exception as e:out["exception"]=strip(str(e))[:800]
 out["pageErrors"]=errors;out["console"]=[{"message":k,"count":v}for k,v in logs.most_common(12)];out["networkRequests"]=len(network)
 ctx.close();return out
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 runs=[]
 def add(*args,**kwargs):
  r=run(b,*args,**kwargs);runs.append(r);print(r['mode'],r['device'],r.get('exception',''),r.get('requeryFailure',''),r.get('end',{}),flush=True)
 add('legacy')
 for mobile in [False,True]:
  add("clean",mobile);add("bound",mobile)
 add('bound',natural=True)
 add('clean',move=False);add('clean',mobile=True,move=False);add('clean',jump=False);add('clean',mobile=True,jump=False)
 ver=b.version;b.close()
assert gh==sha(game.read_bytes())
quality=[]
legacy=runs[0]
reproduced=bool(legacy.get('beforeRequery',{}).get('removed') and legacy.get('oldHelperVisibleAgain') and 'uniformSamplerInfos' in legacy.get('requeryFailure',''))
for i in [1,3]:
 c,r=runs[i:i+2];K=['launch','walk','jump','pause','resume']
 matched=[k for k in K if c.get('captures',{}).get(k) and c['captures'][k]==r.get('captures',{}).get(k) and c['captures'][k]['colors']>=24]
 s=r.get('end',{});n=r.get('negativeControls',{});protected=all(n.get(k,{}).get('rejected') for k in ['invalidEnum','missingTexture','unsetUniform']) and n.get('boundTexturePixel')==[21,77,191,255] and n.get('setUniformPixel')==[255,0,0,255]
 ok=(len(matched)==len(K) and not any(x.get('exception') or x.get('pageErrors') or x.get('networkRequests') for x in [c,r]) and s.get('gets')==1 and s.get('contexts')==1 and s.get('draws',0)>1000 and not s.get('removed',True) and s.get('launched') and r.get('inMenu',{}).get('paused') and not s.get('paused',True) and protected)
 quality.append({"device":r['device'],"exactRgbaCaptureKeys":matched,"negativeControlsPassed":protected,"accepted":bool(ok)})
natural=runs[5];s=natural.get('end',{});live=bool(s.get('draws',0)>1250 and s.get('gets')==1 and not s.get('removed',True) and s.get('launched') and not natural.get('pageErrors') and not natural.get('exception') and not natural.get('networkRequests'))
movement=all(runs[1].get('captures',{}).get(k)!=runs[6].get('captures',{}).get(k) for k in ['walk','jump']) and bool(runs[6].get('end')) and not runs[6].get('exception')
inputProof=[]
for idx,still,nojump in [(1,6,8),(3,7,9)]:
 g,s,n=runs[idx],runs[still],runs[nojump]
 cap=lambda data,k:data.get('captures',{}).get(k,{}).get('sha256')
 inputProof.append({'device':g['device'],'walkDifferentFromNoInput':bool(cap(g,'walk') and cap(s,'walk') and cap(g,'walk')!=cap(s,'walk')),'sameWalkIfJumpNotYetSent':bool(cap(g,'walk') and cap(g,'walk')==cap(n,'walk')),'jumpDifferentFromWalkOnly':bool(cap(g,'jump') and cap(n,'jump') and cap(g,'jump')!=cap(n,'jump'))})
passed=reproduced and all(x['accepted'] for x in quality) and live and movement and all(all([v['walkDifferentFromNoInput'],v['sameWalkIfJumpNotYetSent'],v['jumpDifferentFromWalkOnly']]) for v in inputProof)
out={"scope":"instrumentation lifetime and fixed-time native readback, not platform certification or visual art acceptance","status":"PASS_SCOPED" if passed else "HOLD","chromium":ver,"gameSha256":gh,"gameBytes":len(gb),"lintSha256":sha(lb),"legacyFaultReproduced":reproduced,"selection":quality,"naturalGameplayPassed":live,"stationaryCounterfactualChangedUnderInput":movement,"actualInputProof":inputProof,"runs":runs}
a.report.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['status'],quality,live,movement,flush=True);raise SystemExit(0 if passed else 1)
