from pathlib import Path
import hashlib,json,sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,binary_dilation
sys.path.insert(0,'qa')
from art_acceptance import semantic_masks,source_differential,photo,compare_light
p=Path('.');sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest();J=lambda f:json.load(open(f))
f=J('frozen-art-contract-r15.json');lc=J('local-source-contract.json')
r={q['spec']['id']:q for q in J('cable-native-proof-all.json')}
assert set(r)=={'on','off','reon','hq','portrait','r14'} and all(not q['errors'] and not q['external']for q in r.values())
on,off,hq,base=r['on'],r['off'],r['hq'],r['r14'];a=on['state'];b=off['state'];c=a['cableSource'];assert c['enabled'] and not b['cableSource']['enabled']
assert sha('R14-immutable-compact.html')=='8114fa95f2803be1cb7ccce343bbe4ba82cafe41fb73e4f1570305c45f05f3a4'
assert on['frames']['hero']==r['reon']['frames']['hero'] and off['frames']['hero']==base['frames']['hero']==sha('../drowned-city-reference-round14/compact-hero.png')
assert off['frames']['semantic']==base['frames']['semantic'] and off['frames']['depth']==base['frames']['depth']
assert c['accepted']==3 and len(c['records'])==4 and any(x['unexpected'] for x in c['records'] if not x['accepted']);assert all(not x['unexpected'] and not x['unexpectedNew'] and not x['openEdges'] and all(m['supportHits']>0 and m['shaftSleeve']>0 and m['shaftInsulator']>0 and m['sleeveCable']>0 and m['detached']==0 for m in x['mounting']) and (not x['free'] or x['conductorHits']>0) for x in c['records'] if x['accepted'])
src=J('cable-source-geometry-audit.json');assert src['sameOld'] and src['sameRng'] and src['sameMasonry'] and src['probe']['accepted']==3 and all(q['albedo'] and q['normal'] and q['rough'] for q in src['mapSharing']);
keys=['architecture','surfaceDigest','bankCobbles','debrisGroundContacts','legacyMaps','materialHashes','cityBatch','windows','masonry','clockTerrain','clockPier','clockRubble'];protected={k:a[k]==b[k]for k in keys};assert all(protected.values()),protected
assert a['asset']==b['asset']
assert a['clockComposition']==b['clockComposition']==base['state']['clockComposition'] and a['clockMaterials']==b['clockMaterials']==base['state']['clockMaterials'] and a['clockLight']==b['clockLight']==base['state']['clockLight']
assert c['meshCount']==19 and sum(len(x['mounting'])for x in c['records']if x['accepted'])==5
assert all(x['minimumY']>3.25 for x in c['records']if x['accepted'])
assert a['route']==b['route'] and a['route']['collisionHits']==0 and a['route']['samples']==551
assert on['route']['displacement']>.05 and not on['route']['contact']
def img(f):return np.asarray(Image.open(f).convert('RGB'),np.float64)
def metric(a,b):
 x,y=img(a),img(b);assert x.shape==y.shape
 d=abs(x-y);mx=gaussian_filter(x,(1.5,1.5,0));my=gaussian_filter(y,(1.5,1.5,0));vx=gaussian_filter(x*x,(1.5,1.5,0))-mx*mx;vy=gaussian_filter(y*y,(1.5,1.5,0))-my*my;c=gaussian_filter(x*y,(1.5,1.5,0))-mx*my;s=((2*mx*my+6.5025)*(2*c+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225))
 return {'ssim':float(s.mean()),'mae':float(d.mean()),'changedAny':int(np.any(d>0,axis=2).sum()),'changed3':int((d.max(axis=2)>=3).sum()),'pixels':int(x.shape[0]*x.shape[1])}
def semantic(p):
 x=img('cableproof-'+p+'-semantic.png');return {'clock':(x[:,:,2]>180)&(x[:,:,0]<50)&(x[:,:,1]<50),'kiosk':(x[:,:,1]>180)&(x[:,:,0]<50)&(x[:,:,2]<50),'tram':(x[:,:,0]>180)&(x[:,:,1]<50)&(x[:,:,2]<50),'city':(x[:,:,0]>180)&(x[:,:,1]>180)&(x[:,:,2]<50)}
s0,s1=semantic('off'),semantic('on');preserve={k:{'old':int(s0[k].sum()),'new':int(s1[k].sum()),'changed':int(np.logical_xor(s0[k],s1[k]).sum())}for k in s0}
assert all(v['changed']==0 for v in preserve.values()),preserve
diff=abs(img('cableproof-on-hero.png')-img('cableproof-off-hero.png'));chg=diff.max(2)>=3;yy,xx=np.where(chg);assert len(yy)>0
visibility={'changed3':int(chg.sum()),'top25Pct':int(chg[:int(chg.shape[0]*.25)].sum()),'bounds':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())],'scope':'actual pixel change includes real reflection and shadow; no image similarity claim'}
refPath='../drowned-city-reference-round14/private/IMG_7683(2).jpeg';oldSem=semantic_masks(refPath,'cableproof-off-hero.png',f['semantic_regions']);newSem=semantic_masks(refPath,'cableproof-on-hero.png',f['semantic_regions']);globalLight=compare_light(photo(refPath),photo('cableproof-on-hero.png'),f['frozen_light_tolerances']);assert set(newSem[1])<=set(oldSem[1]) and not globalLight['flags']
ev=lambda f:{'path':f,'sha256':sha(f)}
sources=[]
for s in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair']]:
 n=s['source_id'];d=source_differential('.',s|{'fixed_camera_time_exposure':True,'on':ev('cableproof-on-hero.png'),'off':ev('cableproof-on-'+n+'-off.png')});d['exactReon']=on['pairs'][n]['exact'];assert not d['flags'] and d['exactReon'];sources.append(d)
warm=source_differential('.',lc['warm']|{'fixed_camera_time_exposure':True,'on':ev('cableproof-on-hero.png'),'off':ev('cableproof-on-warm-off.png')});assert not warm['flags'] and warm['outside_pixels']==0 and on['pairs']['warm']['exact'] and on['pairs']['warmNegative']['offExact'] and on['pairs']['warmNegative']['onExact']
assert a['localContrast']['warm']['receivers']==b['localContrast']['warm']['receivers']
x=img('cableproof-on-hero.png');y=img('cableproof-on-city-windows-off.png');n=img('cableproof-on-city-window-water-mask.png');H,W=x.shape[:2];chg=np.max(abs(x-y),axis=2)>=3;m=np.zeros((H,W),bool)
for z in on['windows']['projection']:
 x0,y0,x1,y1=z['bbox'];x0=max(0,int(np.floor(x0))-4);y0=max(0,int(np.floor(y0))-4);x1=min(W,int(np.ceil(x1))+5);y1=min(H,int(np.ceil(y1))+5)
 if x0<x1 and y0<y1:m[y0:y1,x0:x1]=True
water=binary_dilation((n[:,:,1]>205)&(n[:,:,1]>n[:,:,0]+55)&(n[:,:,1]>n[:,:,2]+55),iterations=3);windows={'changed':int(chg.sum()),'outside':int((chg&~(m|water)).sum()),'actualProjectionCount':len(on['windows']['projection']),'exact':on['pairs']['windows']['exact']};assert windows['changed']>40 and windows['outside']==0 and windows['exact']
for n in ('rain','fog'):assert on['pairs'][n]['changed'] and on['pairs'][n]['exact']
rain={k:{'old':b['weather']['roofRain'][k],'new':a['weather']['roofRain'][k],'exact':b['weather']['roofRain'][k]==a['weather']['roofRain'][k]}for k in ('triangles','roofTriangles','glassTriangles','objects','blocked','openWater','otherSolid','drips','narrowAudit','anchors')}
assert a['weather']['roofRain']['narrowAudit']['mismatches']==0
assert {k:v for k,v in a['wetBounce'].items()if k!='tested'}=={k:v for k,v in b['wetBounce'].items()if k!='tested'}
opt={n:metric('cableproof-on-'+n+'.png','cableproof-hq-'+n+'.png')for n in ['hero','roof']+[f'cable-side-{i}'for i in range(6)]+['cable-macro']};assert min(v['ssim']for v in opt.values())>=.995,opt
for k in ('on','hq','portrait'):assert r[k]['orbit']['returned'] and len(set(r[k]['orbit']['side']))==6
for k in ('on','portrait'):assert r[k]['touch']['returned'] and len(set(r[k]['touch']['frames']))==6
u=J('cable-unbatched-proof.json');full=J('cable-full-masonry-proof.json')
assert not u['errors'] and not u['external'] and not full['errors'] and not full['external']
assert full['changed'] and full['exact'] and [v['masonryMode']for v in full['states']]==[1,0,1]
assert all(v['cityBatch']['after']==0 for v in full['states']), 'masonry toggle must not test hidden near source meshes'
assert all(x[0]['hash']!=x[1]['hash'] and x[0]['hash']==x[2]['hash'] for x in u['records'].values())
unbatchOpt={n:metric('cableproof-on-'+n+'.png','cable-unbatched-'+n+'.png')for n in ['hero']+[f'cable-side-{i}'for i in range(6)]+['cable-macro']};assert min(v['ssim']for v in unbatchOpt.values())>=.999
fullMasonryMetric=metric('full-masonry-on.png','full-masonry-off.png');assert fullMasonryMetric['changed3']>0
masonryProof={'partialBatchHeroToggleActuallyIdentical':u['frames']['hero']==u['frames']['masonry-off'],'partialBatchCaveat':'R13 near/city batching still enabled by ?unbatched alone; actual isolated macros change/restore, but partial hero not accepted as source-toggle visual proof','fullSourceToggleMode':'?unbatched&city-unbatched&masonry-test','fullSourceHeroChanged':full['changed'],'fullSourceHeroExactReon':full['exact'],'fullSourceHeroMetric':fullMasonryMetric,'fullSourceNativeFrames':len(full['frames']),'actualThreeMacroPairs':{k:{'changed':v[0]['hash']!=v[1]['hash'],'exact':v[0]['hash']==v[2]['hash']}for k,v in u['records'].items()},'temporaryDiagnosticToggleOnly':True,'productionRainRebuiltOnActualFinalSource':True}
out={'status':'SCOPED_POSITIVE','scope':'Independent original C30 physical cable source on R14 exact immutable candidate; no fence invented, no full-art acceptance','base':{'pr':403,'head':'c2bb8c9ec770d73caaa13cc4f90b54f254c440dd','compactSHA256':sha('R14-immutable-compact.html')},'board':{'revision':68,'commit':'eabf83fa831f9c4aadc4c16d8fb2d710a575f187','claim':'dot-a02-ref-r15-20261228'},'artifact':{n:{'bytes':(p/('Drowned-City-Surface-Forge-'+n+'.html')).stat().st_size,'sha256':sha('Drowned-City-Surface-Forge-'+n+'.html')}for n in ('compact','hq')},'cables':c,'architectureSourceProof':src,'sourceOffExactR14':True,'newReonExact':True,'composition':{'preservedActualMajorSilhouettes':preserve,'visibleChange':visibility,'referenceScope':'private frozen reference supports sparse hanging wire, separate distant posts no evident continuous fence; no copy or art-parity score'},'semantic':{'old':oldSem,'new':newSem,'globalLight':globalLight,'unchangedThresholds':True},'sourceMasks':sources,'warm':warm,'cityWindows':windows,'rainCompare':rain,'fogCompare':{'old':b['weather']['fog'],'new':a['weather']['fog']},'otherProtected':protected,'wetBounceSamePhysicalSourceExceptTestedCount':True,'actualNativeFrames':sum(len(v['frames'])for v in r.values()),'additionalNativeFrames':len(u['frames'])+len(full['frames']),'actualNativeFramesTotal':sum(len(v['frames'])for v in r.values())+len(u['frames'])+len(full['frames']),'masonryNativeProof':masonryProof,'unbatchedAtlasComparison':unbatchOpt,'nativeErrorsInCompletedContexts':0,'externalHTTP':0,'earlierConcurrentTargetCrashes':2,'earlierConcurrentCrashScope':'actual first parallel native on geometryOverlay and portrait startup target crashes; completed contexts rerun sequentially, no device/load stability inferred','opt':opt,'route':{'old':b['route'],'new':a['route'],'actualKeyboard':on['route']},'inspection':{k:{'orbit':r[k]['orbit'],'touch':r[k]['touch']}for k in ('on','hq','portrait')},'cost':{'staticBatchBefore':b['staticBatch'],'staticBatchAfter':a['staticBatch'],'addedRawTriangles':sum(x['triangles']for x in c['records']if x['accepted']),'sharedFull768PBR':True,'addedRawSourceAttributeBytes':src['newSource']['bytes'],'artifactBytesAdded':(p/'Drowned-City-Surface-Forge-compact.html').stat().st_size-(p/'R14-immutable-compact.html').stat().st_size},'criteria':{'C30':{'status':'NEEDS_REWORK','scopedGeometryImproved':True,'reason':'Actual connected cables added sparsely; reference has no clear fence, older related ironwork and full aesthetic coverage remain open.'}},'limits':['physical iPhone and hardware FPS not tested','artistic parity and all85 not established','static loaded cable; no invented wind physics','actual local support edge-triangle crossings, not full dynamic physics or all closed-part containment','owner no previews']}
json.dump(out,open('cable-integration-r15-receipt.json','w'),indent=2)
print(json.dumps({'artifact':out['artifact'],'composition':out['composition'],'sourceMaskFlags':[v['flags']for v in sources],'warm':warm,'windows':windows,'route':out['route'],'nativeFrames':out['actualNativeFrames'],'optMin':min(v['ssim']for v in opt.values()),'semanticFlags':newSem[1],'cost':out['cost']},indent=2))
