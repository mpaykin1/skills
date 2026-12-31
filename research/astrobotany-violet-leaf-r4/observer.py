from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,hashlib,base64,time
p=P.cwd();pre=json.load(open('observer-prereg.json'));out=p/'observer';out.mkdir(exist_ok=True)
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha((p/'VioletForest4.html').read_bytes())==pre['candidateSHA'] and sha((p/'R2-Compact.html').read_bytes())==pre['sourceCompactSHA'] and sha((p/'native/receipt.json').read_bytes())==pre['historicalReceiptSHA']
r={'preregSHA':sha((p/'observer-prereg.json').read_bytes()),'originalStrictHold':'176/177 HOLD retained','cases':[],'status':'RUNNING'}
def save():(out/'receipt.json').write_text(json.dumps(r,indent=2))
INIT="""()=>{const V=window.violetForest,gl=V.renderer.getContext();window._obs={
read(){let a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a);return a},
b64(a){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)},
unb64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))},
async hash(a){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',a));return [...h].map(x=>x.toString(16).padStart(2,'0')).join('')},
counts(){return [V.renderer.info.render.triangles,V.renderer.info.render.calls]},
get gl(){return gl.getError()},
mask(t){const scene=V.foliage.parent,old=[],bg=scene.background;scene.background=new THREE.Color(0);scene.traverse(o=>{if(!o.isMesh||!o.material?.isShaderMaterial)return;let m=o.material,n=m.clone();n.uniforms=m.uniforms;n.fragmentShader='void main(){gl_FragColor=vec4('+ (o===V.foliage?'1.,1.,1.,1.':'0.,0.,0.,1.') +');}';old.push([o,m,n]);o.material=n});V.draw(t);const mask=this.read();for(const [o,m,n] of old){o.material=m;n.dispose()}scene.background=bg;V.draw(t);return mask;}
}}"""
OLD="""async ({eye,center,t})=>{let V=violetForest,Q=_obs;V.look(eye,center);V.draw(t);const a=Q.read(),counts=Q.counts();V.draw(t);const b=Q.read();V.foliage.visible=false;V.draw(t);const hidden=Q.read();V.draw(t);const hidden2=Q.read();V.foliage.visible=true;V.draw(t);const mask=Q.mask(t);const ret=Q.read();const id=new Uint8Array(a.length/4),contrib=new Uint8Array(id.length);let nId=0,nContrib=0,nUnion=0,onlyColor=0;for(let i=0;i<id.length;i++){let k=i*4;id[i]=Boolean(mask[k]||mask[k+1]||mask[k+2]);contrib[i]=a[k]!==hidden[k]||a[k+1]!==hidden[k+1]||a[k+2]!==hidden[k+2]||a[k+3]!==hidden[k+3];nId+=id[i];nContrib+=contrib[i];nUnion+=Boolean(id[i]||contrib[i]);onlyColor+=Boolean(contrib[i]&&!id[i])}
const source=await Q.hash(a),hiddenSHA=await Q.hash(hidden),idSHA=await Q.hash(mask);return{source,repeatExact:await Q.hash(b)===source,hiddenSHA,hiddenRepeatExact:await Q.hash(hidden2)===hiddenSHA,oldReturnExact:await Q.hash(ret)===source,counts,gl:Q.gl,idSHA,nId,nContrib,nUnion,onlyColor,id:Q.b64(id),contrib:Q.b64(contrib)}}"""
NEW="""async ({eye,center,t,close,old})=>{const V=violetForest,Q=_obs,A=__astroLeaf;V.look(eye,center);A.set(0);V.draw(t);const off=Q.read(),counts=Q.counts(),offSHA=await Q.hash(off),id=Q.unb64(old.id),contrib=Q.unb64(old.contrib),idActual=Q.mask(t);const sameId=await Q.hash(idActual)===old.idSHA;V.foliage.visible=false;V.draw(t);const offHidden=await Q.hash(Q.read());V.foliage.visible=true;V.draw(t);let variants=[[1,-1],[2,-1]];if(close)variants.push([1,0],[1,1],[1,2]);let effects=[];for(const [mode,quality] of variants){A.set(mode,quality);V.draw(t);const n=Q.read(),nc=Q.counts(),g=Q.gl;let changed=0,outsideID=0,outsideUnion=0,byContrib=0,onlyID=0,coordinates=[];for(let i=0;i<id.length;i++){let k=i*4;if(n[k]!==off[k]||n[k+1]!==off[k+1]||n[k+2]!==off[k+2]||n[k+3]!==off[k+3]){changed++;if(!id[i]){outsideID++;if(contrib[i])byContrib++;else outsideUnion++;if(coordinates.length<20)coordinates.push({x:i%V.renderer.domElement.width,yTopLeft:V.renderer.domElement.height-1-Math.floor(i/V.renderer.domElement.width),old:[...off.subarray(k,k+4)],effect:[...n.subarray(k,k+4)],sourceContrib:Boolean(contrib[i])})}else if(!contrib[i])onlyID++}}
V.foliage.visible=false;V.draw(t);const hidden=await Q.hash(Q.read());V.foliage.visible=true;A.set(0);V.draw(t);const restored=await Q.hash(Q.read())===offSHA;effects.push({mode,quality,changed,outsideID,outsideUnion,byContrib,onlyID,coordinates,counts:nc,gl:g,hiddenExact:hidden===old.hiddenSHA,offReturned:restored,sha:await Q.hash(n)})}
A.set(1,0);V.draw(0);const a=await Q.hash(Q.read());V.draw(t);const b=await Q.hash(Q.read());V.draw(0);const c=await Q.hash(Q.read());A.set(0);V.draw(t);return{offSHA,offExact:offSHA===old.source,sameId,counts,offHiddenExact:offHidden===old.hiddenSHA,effects,motion:a!==b,motionReturn:a===c,ownerRestored:V.foliage.material===A.owner,geometryExactRef:V.foliage.geometry===A.originalGeometry,offFinal:await Q.hash(Q.read())===offSHA,gl:Q.gl}}"""
def load(c,file,seed,new):
 q=c.new_page();errors=[];http=[];q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
 q.goto((p/file).resolve().as_uri()+f'?probe&seed={seed}',wait_until='commit',timeout=90000);q.wait_for_function('()=>!!window.violetForest?.frames'+('&&document.documentElement.dataset.boot==="READY"' if new else ''),timeout=120000);q.evaluate(INIT);return q,errors,http
checks=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=str(p.parent/'recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 for W,H in pre['orientations']:
  orientation='landscape' if W>H else 'portrait'
  for seed in pre['seeds']:
   views=[('default',*pre['views'][0]),('far',*pre['views'][1]),('close',pre['closeCameras'][str(seed)]['eye'],pre['closeCameras'][str(seed)]['center'])]
   c=b.new_context(offline=True,viewport={'width':W,'height':H},device_scale_factor=1,has_touch=orientation=='portrait');q,e,h=load(c,'R2-Compact.html',seed,False)
   old={}
   for k,eye,center in views:
    old[k]=q.evaluate(OLD,dict(eye=eye,center=center,t=.75))
    checks.extend([old[k]['repeatExact'],old[k]['hiddenRepeatExact'],old[k]['oldReturnExact'],old[k]['gl']==0])
   checks.extend([not e,not h]);c.close()
   c=b.new_context(offline=True,viewport={'width':W,'height':H},device_scale_factor=1,has_touch=orientation=='portrait');q,e,h=load(c,'VioletForest4.html',seed,True)
   rs=[]
   for k,eye,center in views:
    item=q.evaluate(NEW,dict(eye=eye,center=center,t=.75,close=k=='close',old=old[k]))
    item['view']=k;item['old']={x:y for x,y in old[k].items() if x not in ('id','contrib')}
    checks.extend([item['offExact'],item['sameId'],item['offHiddenExact'],item['counts']==old[k]['counts'],item['motion'],item['motionReturn'],item['ownerRestored'],item['geometryExactRef'],item['offFinal'],item['gl']==0])
    for a in item['effects']:checks.extend([a['outsideUnion']==0,a['hiddenExact'],a['offReturned'],a['counts']==item['counts'],a['gl']==0])
    if k=='close':checks.append(any(a['changed']>=100 for a in item['effects']))
    print(orientation,seed,k,[(a['mode'],a['quality'],a['changed'],a['outsideID'],a['outsideUnion'],a['hiddenExact']) for a in item['effects']],flush=True);rs.append(item)
   checks.extend([not e,not h]);c.close();r['cases'].append({'orientation':orientation,'seed':seed,'views':rs,'errors':e,'http':h});save()
 b.close()
r['checks']={'passed':sum(checks),'total':len(checks)};r['status']='INDEPENDENT_SOURCE_OBSERVER_SCOPED_PASS_ORIGINAL_HOLD_RETAINED' if all(checks) else 'INDEPENDENT_SOURCE_OBSERVER_HOLD';save();print(r['status'],r['checks'],flush=True)
