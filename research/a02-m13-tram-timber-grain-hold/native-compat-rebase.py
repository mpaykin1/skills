from pathlib import Path as P
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np,json,hashlib,base64,time,io,os,sys,math
from scipy.ndimage import binary_erosion,binary_dilation
p=P(__file__).resolve().parent;compat=p.parent/'a02-r19-std08-texture-compat-20261231';reb=p/'compat-rebase';quality,orientation=sys.argv[1:3];assert quality in ('compact','hq') and orientation in ('landscape','portrait') and os.environ.get('ROOT_EXCLUSIVE_CHROMIUM')=='YES'
sha=lambda b:hashlib.sha256(b).hexdigest();j=lambda f:json.loads(f.read_bytes());base=compat/'candidate'/f'R19Compat-{quality}.html';candidate=reb/'candidate'/f'R19Compat-M13-{quality}.html';build=j(reb/'build-receipt.json');rp=j(reb/'native-preregister.json');assert sha((reb/'build-receipt.json').read_bytes())==rp['buildSHA'] and sha((compat/'native-aggregate.json').read_bytes())==rp['priorCompatibilityNativeAggregateSHA'] and sha((reb/'cpu-replay/receipt.json').read_bytes())==rp['CPUIdenticalReplayReceiptSHA'];cpu=j(p/'cpu-private.json');ct=j(p/'source-r19/qa/frozen-native-guards.json');spec=ct['camera'][orientation];hero=[spec.get('time',ct['camera']['landscape']['time']),spec['position'],spec['angles']];w,h=spec['viewport'];maskSpecs=[ct['wet_bounce_pair'],*ct['source_pairs'],*ct['optics_pairs'],ct['warm']]
assert len(maskSpecs)==9 and sha((p/'source-r19/qa/frozen-native-guards.json').read_bytes())==build['frozenMaskSHA'] and sha(candidate.read_bytes())==build['outputs'][quality]['sha256'] and sha(base.read_bytes())==build['outputs'][quality]['baselineSHA'] and sha((p/'preregister.json').read_bytes())==build['preregisterSHA'];assert cpu['cpuPASS']
histname={('compact','landscape'):'native-chain-compact-landscape-receipt.json',('compact','portrait'):'native-portrait-inspect-receipt.json',('hq','landscape'):'native-hq-geometry-receipt.json',('hq','portrait'):'native-hq-portrait-inspect-receipt.json'}[(quality,orientation)]
hist=j(p/'prior-native'/histname);histframe=hist['frames']['chain-reon' if (quality,orientation)==('compact','landscape') else 'hero']
out=reb/'native'/f'{quality}-{orientation}';out.mkdir(exist_ok=True,parents=True)
rec={'quality':quality,'orientation':orientation,'status':'RUNNING','frames':{},'checks':{},'errors':[],'http':[],'source':build,'historical':{'browser':hist.get('browser'),'frame':histframe},'scope':'actual independently proven compatible R19 baseline and unchanged M13 timber adapter, strict old source gates, no art promotion','rebasePreregisterSHA':sha((reb/'native-preregister.json').read_bytes()),'priorCompatibleBaseline':rp['baseline'][quality]['compatiblePriorNativeHero'][orientation]};receipt=out/'receipt.json'
def save():receipt.write_text(json.dumps(rec,indent=2))
def log(msg):rec['stage']=msg;save();print(quality,orientation,time.strftime('%H:%M:%S'),msg,flush=True)
def delta(a,b,mask=None):
 d=np.abs(a.astype('i2')-b.astype('i2'))[:,:,:3];m=d.max(2);r={'any':int((m>0).sum()),'changed3':int((m>=3).sum()),'max':int(m.max()),'mae':float(d.mean()),'exactRGBA':bool(np.array_equal(a,b))}
 if mask is not None:r.update({'visibleMaskPixels':int(mask.sum()),'outsideAny':int(((m>0)&~binary_dilation(mask,iterations=2,structure=np.ones((3,3),bool))).sum()),'outside3':int(((m>=3)&~binary_dilation(mask,iterations=2,structure=np.ones((3,3),bool))).sum())})
 return r
def directional(a,mask,axis):
 lum=.2126*a[:,:,0]+.7152*a[:,:,1]+.0722*a[:,:,2];gy,gx=np.gradient(lum);z=binary_erosion(mask,iterations=3,structure=np.ones((3,3),bool));x,y=axis;pa=gx*x+gy*y;pe=-gx*y+gy*x
 if not z.any():return None
 e1=float(np.mean(pa[z]**2));e2=float(np.mean(pe[z]**2))
 return {'pixels':int(z.sum()),'parallelEnergy':e1,'crossEnergy':e2,'crossToParallel':e2/e1 if e1 else None}
def differential(on,off,s):
 d=np.abs(on.astype('i2')-off.astype('i2'))[:,:,:3];v=d.max(2);hit=v>=3;yy,xx=np.indices(hit.shape);yy=(yy+.5)/h;xx=(xx+.5)/w;mask=np.zeros_like(hit)
 for a,b,c,e in s['intended_masks']:mask|=(xx>=a)&(xx<=c)&(yy>=b)&(yy<=e)
 n=int(hit.sum());o=int((hit&~mask).sum());minimum=max(5,w*h*.0001);ratio=o/max(n,1);flags=[]
 if n<minimum:flags.append('SOURCE_LIGHT_INEFFECTIVE')
 if ratio>s['outside_max_ratio']:flags.append('SOURCE_LIGHT_SPILL')
 return{'source_id':s['source_id'],'changed_pixels':n,'changedAny':int((v>0).sum()),'outside_pixels':o,'outside_ratio':ratio,'minimum':minimum,'flags':flags}
def exact(a,b):return bool(np.array_equal(a,b))
macroSource=cpu['macro']['source'];ep=macroSource['eye'];cp=macroSource['sourceWorld'];dd=np.array(cp)-np.array(ep);macroCamera=[1.15,ep,[math.atan2(dd[0],-dd[2]),math.atan2(dd[1],math.hypot(dd[0],dd[2]))]]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=str(p.parent/'recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);rec['browser']=browser.version;assert rec['browser']==rp['browser'];save()
 context=None
 def openPage(f,params=''):
  global context,q
  if context:context.close()
  context=browser.new_context(offline=True,has_touch=orientation=='portrait',device_scale_factor=1,viewport={'width':w,'height':h});q=context.new_page()
  q.on('pageerror',lambda e:rec['errors'].append(str(e)));q.on('console',lambda x:rec['errors'].append(x.text) if x.type=='error' or 'GL_INVALID' in x.text else None);q.on('request',lambda r:rec['http'].append(r.url) if r.url.startswith(('http:','https:')) else None)
  t=time.monotonic();q.goto(f.as_uri()+params,wait_until='commit',timeout=120000);q.wait_for_function('()=>!!window.testState&&(testState.previewReady||testState.error)',timeout=300000)
  if q.evaluate('testState.error'):raise RuntimeError(q.evaluate('testState.error'))
  draw();g=gl();assert g==0,('previewGL',g)
  q.wait_for_function('()=>testState.ready||testState.error',timeout=300000)
  if q.evaluate('testState.error'):raise RuntimeError(q.evaluate('testState.error'))
  draw();return time.monotonic()-t
 def call(n,*a):return q.evaluate('([n,a])=>window[n](...a)',[n,list(a)])
 def draw(cam=hero):return call('pose',*cam)
 def gl():return q.evaluate('()=>{const g=document.querySelector("canvas").getContext("webgl2");g.finish();return g.getError()}')
 def shot(name):
  buf=base64.b64decode(q.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]'));a=np.asarray(Image.open(io.BytesIO(buf)).convert('RGBA')).copy();err=gl()
  if err or rec['errors'] or rec['http'] or a.shape!=(h,w,4):raise RuntimeError(('actual frame',name,err,rec['errors'],rec['http'],a.shape))
  (out/f'{name}.png').write_bytes(buf);rec['frames'][name]={'png':sha(buf),'rgba':sha(a.tobytes()),'bytes':len(buf),'gl':err};save();return a
 try:
  log('original cold same backend');rec['originalReadyS']=openPage(base);old=shot('original-hero');rec['historicalOriginalRGBAExact']=rec['frames']['original-hero']['rgba']==histframe['rgba'];rec['historicalOriginalPNGExact']=rec['frames']['original-hero']['png']==histframe['png'];rec['compatiblePriorRGBAExact']=None if rec['priorCompatibleBaseline'] is None else rec['frames']['original-hero']['rgba']==rec['priorCompatibleBaseline']['rgba'];rec['legacyBaseline']=call('legacyMapProbe');assert len(rec['legacyBaseline'])==9 and all(x['size']==768 for x in rec['legacyBaseline'].values());priorCompat=j(compat/'native'/f'fixed-untraced-compact-{orientation}'/'receipt.json');assert rec['legacyBaseline']==priorCompat['legacyMapProbe'];assert rec['compatiblePriorRGBAExact'] is not False
  draw();oldRepeat=shot('original-hero-repeat');rec['originalSameFrameRepeat']=delta(old,oldRepeat)
  draw(macroCamera);oldMacro=shot('original-world-macro');draw();oldReturn=shot('original-return');rec['originalMacroReturn']=delta(old,oldReturn);log('original done historical '+str(rec['historicalOriginalRGBAExact']))
  rec['candidateReadyS']=openPage(candidate,'?m13-proof');baseOff=shot('hero-off');rec['independentOriginalOff']=delta(old,baseOff)
  rec['sourceOff']=call('m13Probe');rec['hashOff']=call('m13Hashes');rec['legacyOff']=call('legacyMapProbe');assert rec['legacyOff']==rec['legacyBaseline']
  expectedMaps=cpu['atlas']['hashes'];assert rec['sourceOff']['activeFaces']==240 and not rec['sourceOff']['old']['enabled'] and not rec['sourceOff']['alternate']['enabled'] and rec['sourceOff']['sourceMaterials'] and rec['hashOff']['maps']['wood']==expectedMaps and rec['hashOff']['maps']['seat']==expectedMaps
  # Independently established original raw/accepted K4 incident tables.
  src=(p/'source-r19/runtime/kiosk-r2-visibility-cache.mjs').read_text();srcA,_=json.JSONDecoder().raw_decode(src.split('const actual=',1)[1]);rawK=sha(base64.b64decode(srcA['old']));curK=sha(base64.b64decode(srcA['candidate']))
  assert rawK==cpu['physical']['incident'] and rec['hashOff']['contact']==cpu['physical']['contact'] and rec['hashOff']['incident']==curK
  call('kioskStudyMode',False);rec['k4Raw']=call('m13Hashes');assert rec['k4Raw']['incident']==rawK;call('kioskStudyMode',True);rec['k4Reon']=call('m13Hashes');assert rec['k4Reon']==rec['hashOff'];draw();rec['k4ExactReon']=delta(baseOff,shot('k4-rollback'))
  target=call('m13MacroTarget');rec['macroTarget']=target;assert target['sameActualFirst'] and target['sourcePart']==cpu['macro']['source']['part']
  assert np.max(np.abs(np.array(target['camera'][1])-np.array(macroCamera[1])))<1e-9
  # Original geometry and actual macro off same current backend.
  draw(target['camera']);offMacro=shot('world-macro-off');rec['independentOriginalMacroOff']=delta(oldMacro,offMacro);draw()
  rec['sourceOffHeroStats']=draw()
  # Flat geometry diagnostics disregard UV: actual source identical OFF/ON.
  geometryOff={}
  for m in ['neutral','silhouette','depth']:
   call('geometryView',m);geometryOff[m]=shot('geometry-'+m+'-off')
  call('semanticAssetView');geometryOff['semantic']=shot('geometry-semantic-off');draw()
  call('m13Mode',True);rec['sourceOnHeroStats']=draw();on=shot('hero-on');rec['sourceOn']=call('m13Probe');rec['hashOn']=call('m13Hashes');rec['mapsFieldsExact']=rec['hashOn']==rec['hashOff'];rec['legacyOn']=call('legacyMapProbe');rec['legacyExact']=rec['legacyOn']==rec['legacyOff']==rec['legacyBaseline'];assert rec['legacyExact'];rec['heroDelta']=delta(baseOff,on);rec['drawCallsExact']=rec['sourceOffHeroStats']['stats']['calls']==rec['sourceOnHeroStats']['stats']['calls']
  assert rec['mapsFieldsExact'] and rec['drawCallsExact'] and rec['sourceOn']['old']['enabled'] and rec['sourceOn']['alternate']['enabled'] and rec['sourceOn']['old']['currentCorrect'] and rec['sourceOn']['alternate']['currentCorrect']
  rec['geometry']={}
  for m in ['neutral','silhouette','depth']:
   call('geometryView',m);rec['geometry'][m]=delta(geometryOff[m],shot('geometry-'+m+'-on'))
  call('semanticAssetView');rec['geometry']['semantic']=delta(geometryOff['semantic'],shot('geometry-semantic-on'));draw();rec['geometryReturn']=delta(on,shot('geometry-return'))
  draw(target['camera']);onMacro=shot('world-macro-on');call('m13Mode',False);draw(target['camera']);offMacro2=shot('world-macro-off2');call('m13Mode',True);draw(target['camera']);reonMacro=shot('world-macro-reon');rec['worldMacro']={'delta':delta(offMacro,onMacro),'offRepeat':delta(offMacro,offMacro2),'reonExact':delta(onMacro,reonMacro)};draw()
  rec['inspection']=[]
  for label,rotation in [('a',.65),('b',-.65)]:
   info=call('m13Inspect',rotation);a=shot('inspect-'+label+'-on');idProof=call('m13VisibleMask');mask=shot('inspect-'+label+'-id')[:,:,0]>0
   call('m13InspectEnd');call('m13Mode',False);info0=call('m13Inspect',rotation);b=shot('inspect-'+label+'-off');call('m13InspectEnd');call('m13Mode',True);info1=call('m13Inspect',rotation);a2=shot('inspect-'+label+'-reon');call('m13InspectEnd')
   d=delta(a,b,mask);d.update({'idProof':idProof,'sameCamera':all(info[k]==info0[k]==info1[k] for k in ['centre','angle','el','dist','light','grainScreenAxis']),'reonExact':exact(a,a2),'offDirection':directional(b,mask,info['grainScreenAxis']),'onDirection':directional(a,mask,info['grainScreenAxis'])})
   d['macroScopedPass']=d['visibleMaskPixels']>=10 and d['changed3']>=10 and d['outside3']==0 and d['sameCamera'] and d['reonExact'];rec['inspection'].append(d);save()
  draw();rec['inspectHeroReturn']=delta(on,shot('inspect-return'));call('m13Mode',False);draw();rec['offRollback']=delta(baseOff,shot('hero-off-rollback'));call('m13Mode',True);draw();rec['onRollback']=delta(on,shot('hero-on-reon'))
  log('macro complete')
  if quality=='compact' and orientation=='landscape':
   for s in maskSpecs:
    n=s['source_id']
    def toggle(v):
     if n==ct['warm']['source_id']:call('localContrastSource','warm',v)
     elif n in ['wet-bounce','kiosk','cold-arch','cold-tram']:call('semanticSource',n,v)
     else:call('waterOptics',n,v)
    toggle(False);draw();a=shot(n+'-off');toggle(True);draw();b=shot(n+'-reon');d=differential(on,a,s);d['exactReon']=exact(on,b);d['pass']=not d['flags'] and d['exactReon'] and (n!=ct['warm']['source_id'] or d['outside_pixels']==0) and (n!='wet-bounce' or d['changed_pixels']>=42);rec['checks'][n]=d;log(n+' '+str(d['changed_pixels'])+'/'+str(d['outside_pixels'])+' '+str(d['pass']))
   cams={'far-hero':hero,'near-c24-guide':call('tramGuideMacroTarget')['camera'],'near-c13-frame':call('paneMacroTarget')['camera']};phases=[1.15,1.65,2.15];rec['phase']={};rec['temporal']={}
   vals={}
   for enabled,label in [(False,'off'),(True,'on')]:
    call('m13Mode',enabled)
    for name,cam in cams.items():
     for phase in phases:
      draw([phase,cam[1],cam[2]]);vals[label,name,phase]=shot('phase-'+label+'-'+name+'-'+str(phase))
   for name in cams:
    for phase in phases:rec['phase'][name+'-'+str(phase)]=delta(vals['off',name,phase],vals['on',name,phase])
    for a,b in zip(phases,phases[1:]):
     u=vals['on',name,b].astype('i2')-vals['on',name,a].astype('i2');v=vals['off',name,b].astype('i2')-vals['off',name,a].astype('i2');uh=np.abs(u[:,:,:3]).max(2)>=3;vh=np.abs(v[:,:,:3]).max(2)>=3;union=uh|vh
     rec['temporal'][name+'-'+str(a)+'-'+str(b)]={'signedExact':exact(u,v),'signedMaxDelta':int(np.abs(u-v).max()),'supportIoU':float((uh&vh).sum()/union.sum()) if union.any() else 1.}
   save()
  draw();rec['finalReturn']=delta(on,shot('final-return'))
  rec['scopedMaterialNative']=all(d['macroScopedPass'] for d in rec['inspection']) and rec['worldMacro']['delta']['changed3']>=10 and rec['mapsFieldsExact'] and rec['drawCallsExact'] and all(d['exactRGBA'] for d in rec['geometry'].values()) and rec['offRollback']['exactRGBA'] and rec['onRollback']['exactRGBA']
  rec['strictSourceNative']=rec['scopedMaterialNative'] and rec['legacyExact'] and rec['compatiblePriorRGBAExact'] is not False and rec['independentOriginalOff']['exactRGBA'] and rec['independentOriginalMacroOff']['exactRGBA'] and rec['originalSameFrameRepeat']['exactRGBA'] and rec['originalMacroReturn']['exactRGBA'] and rec['geometryReturn']['exactRGBA'] and rec['inspectHeroReturn']['exactRGBA'] and rec['finalReturn']['exactRGBA'] and all(x['pass'] for x in rec['checks'].values()) and all(x['exactRGBA'] for x in rec.get('phase',{}).values()) and all(x['signedExact'] for x in rec.get('temporal',{}).values())
  rec['status']='SCOPED_NATIVE_PASS_STRICT_SOURCE_HELD_FOR_ART_REVIEW' if rec['strictSourceNative'] else 'SCOPED_NATIVE_HOLD'
 except Exception as e:rec['status']='HOLD_ERROR';rec['failure']=repr(e);print('FAIL',repr(e),flush=True);raise
 finally:
  if context:context.close()
  browser.close();log(rec['status'])
