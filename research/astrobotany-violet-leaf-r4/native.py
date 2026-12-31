from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,hashlib,time
p=P.cwd();pre=json.load(open('preregister.json'));r={'status':'RUNNING','preregisterSHA':hashlib.sha256(P('preregister.json').read_bytes()).hexdigest(),'cases':[]}
out=p/'native';out.mkdir(exist_ok=True)
def save(): (out/'receipt.json').write_text(json.dumps(r,indent=2))
def sha(f):return hashlib.sha256(P(f).read_bytes()).hexdigest()
assert sha('R2-Compact.html')==pre['sourceCompactSHA'] and sha('VioletForest4.html')==pre['candidateSHA']
assert sha('VioletForest4-OuterCorrupt.html')==pre['outerCorruptSHA'] and sha('VioletForest4-InnerCorrupt.html')==pre['innerCorruptSHA']
INIT="""()=>{const V=window.violetForest,gl=V.renderer.getContext();window._qa={
read(){let a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a);return a},
async hash(a){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',a));return [...h].map(x=>x.toString(16).padStart(2,'0')).join('')},
counts(){return [V.renderer.info.render.triangles,V.renderer.info.render.calls]},
get gl(){return gl.getError()},
async frame(eye,center,t){V.look(eye,center);V.draw(t);const a=this.read();return {sha:await this.hash(a),counts:this.counts(),gl:this.gl}},
mask(t){const scene=V.foliage.parent,old=[],bg=scene.background;scene.background=new THREE.Color(0);
scene.traverse(o=>{if(!o.isMesh||!o.material?.isShaderMaterial)return;let m=o.material,n=m.clone();n.uniforms=m.uniforms;n.fragmentShader='void main(){gl_FragColor=vec4('+ (o===V.foliage?'1.,1.,1.,1.':'0.,0.,0.,1.') +');}';old.push([o,m,n]);o.material=n});
V.draw(t);const mask=this.read();for(const [o,m,n] of old){o.material=m;n.dispose()}scene.background=bg;V.draw(t);return mask;}
};}"""
TEST="""async ({eye,center,t,close})=>{const V=window.violetForest,Q=window._qa,A=window.__astroLeaf;V.look(eye,center);A.set(0);V.draw(t);const original=Q.read(),counts=Q.counts(),off=await Q.hash(original);const mask=Q.mask(t);let maskPixels=0;for(let i=0;i<mask.length;i+=4)if(mask[i]||mask[i+1]||mask[i+2])maskPixels++;
const modes=[[1,-1],[2,-1]];if(close)modes.push([1,0],[1,1],[1,2]);let effects=[],allHashes=[];
for(const [mode,quality] of modes){A.set(mode,quality);V.draw(t);let n=Q.read(),diff=0,outside=0,max=0;for(let i=0;i<n.length;i+=4){let d=Math.max(Math.abs(n[i]-original[i]),Math.abs(n[i+1]-original[i+1]),Math.abs(n[i+2]-original[i+2]),Math.abs(n[i+3]-original[i+3]));if(d){diff++;max=Math.max(max,d);if(!(mask[i]||mask[i+1]||mask[i+2]))outside++}}
const h=await Q.hash(n);allHashes.push(h);const nc=Q.counts(),err=Q.gl;A.set(0);V.draw(t);effects.push({mode,quality,changed:diff,outside,max,hash:h,counts:nc,gl:err,offReturn:await Q.hash(Q.read())===off})}
A.set(1,0);V.draw(0);const still=await Q.hash(Q.read());V.draw(t);const motion=await Q.hash(Q.read());V.draw(0);const stillReturn=await Q.hash(Q.read());A.set(0);V.draw(t);return {off,counts,maskPixels,effects,motion:still!==motion,stillReturn:still===stillReturn,materialRestored:V.foliage.material===A.owner,geometryRef:V.foliage.geometry===A.originalGeometry,offFinal:await Q.hash(Q.read())===off,gl:Q.gl}}"""
def load(c,f,seed,new,h=''):
 q=c.new_page();errors=[];http=[];q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
 q.goto((p/f).resolve().as_uri()+f'?probe&seed={seed}'+h,wait_until='commit',timeout=90000)
 q.wait_for_function('()=>!!window.violetForest?.frames'+('&&document.documentElement.dataset.boot==="READY"' if new else ''),timeout=120000)
 q.evaluate(INIT);return q,errors,http
def frame(q,eye,center,t):return q.evaluate('async v=>await _qa.frame(v.eye,v.center,v.t)',dict(eye=eye,center=center,t=t))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=str(p.parent/'recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 for wh in pre['native']['orientations']:
  name='landscape' if wh[0]>wh[1] else 'portrait'
  for seed in pre['seeds']:
   views=[('default',*pre['native']['defaultAndFar'][0]),('far',*pre['native']['defaultAndFar'][1]),('close',pre['native']['closeCameras'][str(seed)]['eye'],pre['native']['closeCameras'][str(seed)]['center'])]
   c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1,has_touch=name=='portrait');q,e,h=load(c,'R2-Compact.html',seed,False)
   refs={k:frame(q,eye,center,.75) for k,eye,center in views};assert not e and not h;assert all(x['gl']==0 for x in refs.values());c.close()
   c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1,has_touch=name=='portrait');q,e,h=load(c,'VioletForest4.html',seed,True)
   result=[]
   for k,eye,center in views:
    x=q.evaluate(TEST,dict(eye=eye,center=center,t=.75,close=k=='close'));x['view']=k;x['reference']=refs[k]
    print(name,seed,k,json.dumps(x),flush=True);result.append(x)
    # Record exact candidates first; frozen strict checks at end so all reliable observations retained.
   q.get_by_role('button',name='Живые жилки').click();assert q.evaluate('__astroLeaf.state().mode')==1
   q.get_by_role('button',name='LOD1').click();assert q.evaluate('__astroLeaf.state().quality')==1
   q.get_by_role('button',name='Оригинал').click();assert q.evaluate('__astroLeaf.state().mode')==0
   # Native drawer original camera input in fixed probe mode, draw manually after input.
   eye0=q.evaluate('violetForest.camera.position.toArray()')
   if name=='landscape':
    q.mouse.move(180,130);q.mouse.down();q.mouse.move(230,175,steps=3);q.mouse.up()
    q.mouse.wheel(0,-100)
   else:
    sess=c.new_cdp_session(q)
    def touch(k,pts):sess.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i}for i,(x,y)in enumerate(pts)]})
    touch('touchStart',[(100,200)]);touch('touchMove',[(140,240)]);touch('touchEnd',[])
    touch('touchStart',[(90,220),(190,220)]);touch('touchMove',[(70,220),(210,220)]);touch('touchEnd',[])
   eye1=q.evaluate('violetForest.camera.position.toArray()')
   r['cases'].append({'orientation':name,'seed':seed,'views':result,'actualControl':eye0!=eye1,'errors':e,'http':h});save()
   if seed==45173:
    _,eye,center=views[-1];q.evaluate('v=>{violetForest.look(v[0],v[1]);__astroLeaf.set(0);violetForest.draw(.75)}',[eye,center]);(out/f'{name}-close-source.png').write_bytes(q.screenshot());q.evaluate('()=>{__astroLeaf.set(2,0);violetForest.draw(.75)}');(out/f'{name}-close-dry.png').write_bytes(q.screenshot())
   c.close()
 # Exact fallback and negative guard.
 c=b.new_context(offline=True,viewport={'width':360,'height':640},device_scale_factor=1);q,e,h=load(c,'VioletForest4.html',45173,True,'#fallback');eye,center=pre['native']['defaultAndFar'][0];f=frame(q,eye,center,.75);base=next(x for x in r['cases'] if x['orientation']=='portrait' and x['seed']==45173)['views'][0]
 r['fallback']={'route':q.evaluate('__astroRoute'),'exact':f['sha']==base['off'],'errors':e,'http':h,'gl':f['gl']};c.close();save()
 for lab,needle in [('Outer','повреждён HTML-файл'),('Inner','source CRC integrity')]:
  c=b.new_context(offline=True,viewport={'width':360,'height':640});q=c.new_page();q.goto((p/f'VioletForest4-{lab}Corrupt.html').resolve().as_uri(),wait_until='commit');q.wait_for_function('document.documentElement.dataset.boot==="ERROR"',timeout=90000);r[lab]={'error':q.locator('#astroError').inner_text(),'visible':q.locator('#astroError').is_visible(),'frames':q.evaluate('window.violetForest?.frames||0')};c.close();save()
 c=b.new_context(offline=True,java_script_enabled=False);q=c.new_page();q.goto((p/'VioletForest4.html').resolve().as_uri());r['disabledJSVisible']=q.locator('#astroBoot').is_visible();c.close();b.close()
 checks=[]
 for z in r['cases']:
  checks.extend([not z['errors'],not z['http'],z['actualControl']])
  for v in z['views']:
   checks.extend([v['off']==v['reference']['sha'],v['counts']==v['reference']['counts'],v['offFinal'],v['stillReturn'],v['geometryRef'],v['materialRestored'],v['gl']==0])
   checks.extend(all(a['outside']==0 and a['offReturn'] and a['counts']==v['counts'] and a['gl']==0 for a in v['effects']) for _ in [0])
 for seed in pre['seeds']:checks.append(any(e['changed']>=100 for z in r['cases'] if z['seed']==seed for v in z['views'] if v['view']=='close' for e in v['effects']))
 checks.extend([r['fallback']['route']=='fflate',r['fallback']['exact'],not r['fallback']['errors'],not r['fallback']['http'],r['fallback']['gl']==0,r['Outer']['visible'],r['Outer']['frames']==0,'повреждён HTML-файл'in r['Outer']['error'],r['Inner']['visible'],r['Inner']['frames']==0,'source CRC integrity'in r['Inner']['error'],r['disabledJSVisible']])
 r['checks']={'total':len(checks),'passed':sum(checks)};r['status']='SCOPED_PASS_V040_HOLD' if all(checks) else 'HOLD';save()
 print(r['status'],r['checks'])
