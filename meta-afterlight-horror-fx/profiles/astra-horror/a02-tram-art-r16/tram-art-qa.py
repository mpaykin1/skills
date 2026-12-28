from pathlib import Path
import json,hashlib,sys,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,binary_dilation
sys.path.insert(0,'qa')
from art_acceptance import semantic_masks,source_differential,photo,compare_light
p=Path('.');J=lambda n:json.load(open(n));sha=lambda n:hashlib.sha256(Path(n).read_bytes()).hexdigest()
f=J('frozen-art-contract-r15.json');lc=J('local-source-contract.json')
r={q['spec']['id']:q for mode in ['on','hq','portrait','r15'] for q in J('tram-art-native-proof-'+mode+'.json')}
assert set(r)=={'on','hq','portrait','r15'} and all(not q['errors'] and not q['external']for q in r.values())
on,hq,portrait,base=[r[k]for k in ['on','hq','portrait','r15']];a=on['state'];b=base['state'];g=a['tramArt']
assert sha('R15-immutable-compact.html')=='fff4d1aa09153e81c0d11fbdaea97e35adf742bf485610bb816e21fa0cc13e6c'
assert on['localArt']['off']==base['frames']['hero']==sha('../drowned-city-reference-round15/compact-hero.png')
assert on['frames']['hero']==on['localArt']['reon'] and portrait['frames']['hero']==portrait['localArt']['reon']
assert portrait['localArt']['off']==sha('../drowned-city-reference-round15/portrait-hero.png')
assert on['frames']['semantic']==base['frames']['semantic'] and on['frames']['depth']==base['frames']['depth']
assert g['beforeGeometry']==g['afterGeometry']==hq['state']['tramArt']['beforeGeometry']==portrait['state']['tramArt']['beforeGeometry']
assert g['beforeGeometry']['donors']==13 and g['sourceMapIdentitiesExact'] and g['sourceMapAllocations']==0 and g['geometryDelta']==0
assert all(v.get('affected')==0 for v in g['protectedMasks'].values()) and all(v['sourceMissing']==0 for v in g['roles'].values())
keys=['architecture','surfaceDigest','bankCobbles','debrisGroundContacts','legacyMaps','materialHashes','cityBatch','windows','masonry','clockTerrain','clockPier','clockRubble','asset','staticBatch','cableSource','wetBounce']
protected={k:a.get(k)==b.get(k)for k in keys};assert all(protected.values()),protected
assert a['weather']==b['weather'], 'unrelated rain/fog/geometry source changed'
assert a['localContrast']['warm']['receivers']==b['localContrast']['warm']['receivers']
assert a['tramArtMaps']==hq['state']['tramArtMaps']==portrait['state']['tramArtMaps']
assert all(v['size']==[768,768]for m in a['tramArtMaps'].values()for v in m.values()if v is not None)
assert a['route']==b['route'] and a['route']['collisionHits']==0 and a['route']['samples']==551
assert on['route']['displacement']>.05 and not on['route']['contact']
def img(n):return np.asarray(Image.open(n).convert('RGB'),np.float64)
def metric(xn,yn):
 x,y=img(xn),img(yn);assert x.shape==y.shape
 d=abs(x-y);mx=gaussian_filter(x,(1.5,1.5,0));my=gaussian_filter(y,(1.5,1.5,0));vx=gaussian_filter(x*x,(1.5,1.5,0))-mx*mx;vy=gaussian_filter(y*y,(1.5,1.5,0))-my*my;c=gaussian_filter(x*y,(1.5,1.5,0))-mx*my;s=((2*mx*my+6.5025)*(2*c+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225))
 return {'ssim':float(s.mean()),'mae':float(d.mean()),'changedAny':int(np.any(d>0,axis=2).sum()),'changed3':int((d.max(axis=2)>=3).sum()),'pixels':int(x.shape[0]*x.shape[1])}
def stats(x,m):
 v=x[m]/255.;l=v@np.array([.2126,.7152,.0722]);return {'pixels':int(m.sum()),'lumaMean':float(l.mean()),'lumaMedian':float(np.median(l)),'lumaStd':float(l.std()),'darkBelow.1':float((l<.1).mean()),'warmProxy':float(((v[:,0]>v[:,2]*1.10)&(v[:,0]>.08)).mean()),'contrast90_10':float(np.quantile(l,.9)-np.quantile(l,.1))}
x=img('on-hero.png');y=img('on-tram-art-off.png');s=img('on-semantic.png');t=(s[:,:,0]>180)&(s[:,:,1]<50)&(s[:,:,2]<50)
n0=img('on-tram-art-water-normal-on.png');n1=img('on-tram-art-water-normal-off.png')
wm=lambda n:(n[:,:,1]>205)&(n[:,:,1]>n[:,:,0]+55)&(n[:,:,1]>n[:,:,2]+55)
w=wm(n0)|wm(n1);fractional=(s[:,:,0]>s[:,:,1]+15)&(s[:,:,0]>s[:,:,2]+15)
normalDiff=w&np.any(n0!=n1,axis=2);pure=w&~fractional;actualWaterNormalDiff=int(normalDiff.sum());pureNormalDiff=int((normalDiff&pure).sum());assert pureNormalDiff==0
chg=np.max(abs(x-y),axis=2)>=3;allowed=binary_dilation(t|w,iterations=3);outsideMask=chg&~allowed;outside=int(outsideMask.sum())
def mixed_records(m):return [{'x':int(xx),'y':int(yy),'actualNativeSemanticRGB':s[yy,xx].astype(int).tolist(),'localChangedRGB':(x[yy,xx]-y[yy,xx]).astype(int).tolist()}for yy,xx in zip(*np.where(m))]
# Keep strict initial diagnostic counts; prove isolated residuals are genuine fractional MSAA
# tram-ID samples (positive red coverage over neutral grey/black), not non-tram leakage.
assert outside<=1 and actualWaterNormalDiff<=1 and not (outsideMask&~fractional).any() and not (normalDiff&~fractional).any()
assert int((chg&t).sum())>=4000
footprint={'actualTramPixels':int(t.sum()),'changedAtLeast3RGB':int(chg.sum()),'tramChanged':int((chg&t).sum()),'waterChanged':int((chg&w).sum()),'strictOutsideFullRedTramOrWater3pxAliasBand':outside,'strictOutsideActualMixedMSAARecords':mixed_records(outsideMask),'outsideTrueTramFractionalNativeIDOrWater':int((outsideMask&~fractional).sum()),'waterNormalActualSurfacePixels':int(w.sum()),'waterNormalStrictChangedPixels':actualWaterNormalDiff,'waterNormalMixedMSAARecords':mixed_records(normalDiff),'waterNormalPureSurfaceChangedPixels':pureNormalDiff,'scope':'strict initial full-red semantic and green water-normal diagnostic retains observed mixed MSAA pixels; actual fractional red ID identifies them physically as tram-covered, pure water normal exact. No frozen source mask or threshold changed; reflected/refracted color may change causally'}
refPath='../drowned-city-reference-round15/private/IMG_7683(2).jpeg';ref=img(refPath);im=Image.new('1',(ref.shape[1],ref.shape[0]));ImageDraw.Draw(im).polygon([(528,224),(560,206),(777,145),(800,158),(812,191),(798,293),(631,302),(548,292),(511,282)],fill=1);rm=np.asarray(im,dtype=bool)
localVisual={'before':stats(y,t),'after':stats(x,t),'referenceApproximatePolygon':stats(ref,rm),'scope':'descriptive Rec709 sRGB display metrics on actual native tram silhouette; approximate owner reference polygon only for visual context, not art parity score or pixel transfer'}
refSem=semantic_masks(refPath,'on-tram-art-off.png',f['semantic_regions']);newSem=semantic_masks(refPath,'on-hero.png',f['semantic_regions']);globalLight=compare_light(photo(refPath),photo('on-hero.png'),f['frozen_light_tolerances']);assert set(newSem[1])<=set(refSem[1]) and not globalLight['flags']
ev=lambda f:{'path':f,'sha256':sha(f)}
sources=[]
for z in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair']]:
 n=z['source_id'];d=source_differential('.',z|{'fixed_camera_time_exposure':True,'on':ev('on-hero.png'),'off':ev('on-'+n+'-off.png')});d['exactReon']=on['pairs'][n]['exact'];assert not d['flags'] and d['exactReon'];sources.append(d)
warm=source_differential('.',lc['warm']|{'fixed_camera_time_exposure':True,'on':ev('on-hero.png'),'off':ev('on-warm-off.png')});assert not warm['flags'] and warm['outside_pixels']==0 and on['pairs']['warm']['exact'] and on['pairs']['warmNegative']['offExact'] and on['pairs']['warmNegative']['onExact']
x=img('on-hero.png');y=img('on-city-windows-off.png');n=img('on-city-window-water-mask.png');H,W=x.shape[:2];cc=np.max(abs(x-y),axis=2)>=3;m=np.zeros((H,W),bool)
for z in on['windows']['projection']:
 x0,y0,x1,y1=z['bbox'];x0=max(0,int(np.floor(x0))-4);y0=max(0,int(np.floor(y0))-4);x1=min(W,int(np.ceil(x1))+5);y1=min(H,int(np.ceil(y1))+5)
 if x0<x1 and y0<y1:m[y0:y1,x0:x1]=True
water=binary_dilation(wm(n),iterations=3);windows={'changed':int(cc.sum()),'outside':int((cc&~(m|water)).sum()),'actualProjectionCount':len(on['windows']['projection']),'exact':on['pairs']['windows']['exact']};assert windows['changed']>40 and windows['outside']==0 and windows['exact']
for n in ('rain','fog'):assert on['pairs'][n]['changed'] and on['pairs'][n]['exact']
opt={n:metric('on-'+n+'.png','hq-'+n+'.png')for n in ['hero']+[f'tram-side-{i}'for i in range(6)]+[f'tram-close-{k}'for k in ['side','front','opposite']]};assert min(v['ssim']for v in opt.values())>=.995,opt
for q in (on,hq,portrait):assert q['orbit']['returned'] and len(set(q['orbit']['side']))==6
for q in (on,portrait):
 assert q['touch']['returned'] and len(set(q['touch']['frames']))==6
 assert q['localArt']['changed'] and q['localArt']['exact'] and all(z['changed'] and z['exact']for z in q['orbit']['closeFrames'].values())
pm=on['protectedMaterials'];assert {v['id']for v in pm}=={'clock-bronze','clock-enamel-glass','kiosk','stone','rail','roof','city'} and all(v['exact']for v in pm)
# Material flags stay honest: new source pass improves actual original tram finish, not approved all-85.
macroDiff={k:metric('on-tram-close-'+k+'.png','on-tram-close-'+k+'-off.png')for k in ('side','front','opposite')}
out={'scope':'Independent R16 original tram exterior weathered finish from exact R15. No artistic parity or all85 acceptance.','base':{'pr':404,'head':'6e264d4160ae3ddf79be3a070c7ebcf856c6ec8a','compactSHA256':sha('R15-immutable-compact.html')},'board':{'revision':71,'commit':'804ca2091e51d886390183319c9c3cd5025429b5','blob':'72d69d044b0bc03143f5e8d2475a707462bd5b8c','claim':'dot-a02-tram-art-r16-20261228'},'artifact':{n:{'bytes':(p/('Drowned-City-Surface-Forge-'+n+'.html')).stat().st_size,'sha256':sha('Drowned-City-Surface-Forge-'+n+'.html')}for n in ('compact','hq')},'cost':{'artifactBytesAdded':(p/'Drowned-City-Surface-Forge-compact.html').stat().st_size-(p/'R15-immutable-compact.html').stat().st_size,'geometryDelta':0,'additionalDrawBatches':0,'newTextureAllocations':0,'hardwareFPSMeasured':False},'source':g,'exactSourceMaps':a['tramArtMaps'],'sourceOffExactR15LandscapePortrait':True,'sourceOnExactRestore':True,'geometrySemanticAndDepthExactR15':True,'localArtFootprint':footprint,'localVisual':localVisual,'actualMacroDiff':macroDiff,'protectedMaterialChecks':pm+[{'id':'water','actualSurfaceNormalExact':True,'scope':'native actual debug normal surface only; causal reflection color may change'}],'protectedRuntimeKeys':protected,'semantic':{'before':refSem,'after':newSem,'globalLight':globalLight,'unchangedThresholds':True},'frozenSourceMasks':sources,'warm':warm,'cityWindows':windows,'weatherSourceExact':True,'sourceAtlas':opt,'route':{'prior':b['route'],'current':a['route'],'actualKeyboard':on['route']},'inspection':{k:{'orbit':r[k]['orbit'],'touch':r[k]['touch']}for k in ('on','hq','portrait')},'nativeFrames':sum(len(v['frames'])for v in r.values()),'zeroNativeJSErrorAndExternalHTTP':True,'criteria':{'A02-STD-03-ASSET':'SCOPED_ARTISTIC_IMPROVEMENT','tram':'NEEDS_REWORK','remainingMaterialFlags':['stone','tram','clock-bronze','clock-enamel-glass','kiosk','rail','water','city','roof'],'ownerAcceptance':'NOT_REQUESTED'},'limits':['existing tram roof and source leaf shape still repetitive; current tram still substantially darker and less contrasty than approximate reference; not full reference geometry/material parity','side runoff is constrained to actual side seams/rivets/sill/gutter, end anchor and projected gravity drift approximate','static external surface film with source-based physical shader relief, no new true thickness/chipped geometry or animations','actual source maps unchanged, no external texture or owner pixels transferred','physical iPhone Safari/device FPS not measured','no all85 or owner visuals']}
json.dump(out,open('artifact-manifest-tram-art-r16.json','w'),indent=2)
print(json.dumps({'artifact':out['artifact'],'source':g,'footprint':footprint,'localVisual':localVisual,'macroDiff':macroDiff,'frozenFlags':[v['flags']for v in sources],'warm':warm,'windows':windows,'nativeFrames':out['nativeFrames'],'optMin':min(v['ssim']for v in opt.values()),'semanticFlags':newSem[1],'protected':protected},indent=2))
