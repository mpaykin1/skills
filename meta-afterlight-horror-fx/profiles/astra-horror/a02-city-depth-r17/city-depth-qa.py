from pathlib import Path
import hashlib,json,sys,itertools,math,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,binary_dilation
sys.path.insert(0,'qa')
from art_acceptance import semantic_masks,source_differential,photo,compare_light
p=Path('.');J=lambda n:json.load(open(n));sha=lambda n:hashlib.sha256(Path(n).read_bytes()).hexdigest()
f=J('frozen-art-contract-r16.json');lc=J('local-source-contract.json')
r={mode:J('native-city-depth-'+mode+'.json')for mode in ['on','off','reon','hq','portrait']}
on,off,hq,portrait,reon=[r[k]for k in ('on','off','hq','portrait','reon')];a=on['state'];b=off['state'];src=J('city-relief-source-audit.json');g=a['cityRelief']
assert all(not q['errors'] and not q['external']for q in r.values())
assert all(sha(mode+'-'+name+'.png')==digest for mode,q in r.items() for name,digest in q['frames'].items()),'actual native frame digest mismatch (including interrupted duplicate sequence)'
assert sha('R16-immutable-compact.html')=='a4cc8f60134e073fceb5402836c66471b6362f69a809486416950247c7d40a87'
assert off['frames']['hero']==sha('../drowned-city-reference-round16/compact-hero.png')
assert off['frames']['deep']==sha('../drowned-city-reference-round16/window-compact-deep.png')
assert off['frames']['close']==sha('../drowned-city-reference-round16/window-compact-close.png')
assert on['frames']['hero']==reon['frames']['hero']
# Existing physical room compact radiance storage differs from HQ by design (city-hill-source.mjs
# passes DETAIL_SIZE===512 into createWindowInteriorFactory); digest includes all geometry attrs.
# Exact source mutation check is within each encoding, plus fresh compact OFF source equality and
# equal geometry counts across the matched visual HQ pair. Do not claim cross-codec raw identity.
assert g['sourceGeometryExact'] and g['before']==g['after']==b['cityRelief']['before']
for mode,q in r.items():
 z=q['state']['cityRelief'];assert z['sourceGeometryExact'] and z['before']==z['after']
 assert {k:v for k,v in z['before'].items()if k!='hash'}=={k:v for k,v in g['before'].items()if k!='hash'}
 if mode!='hq':assert z['before']==g['before']
assert hq['state']['cityRelief']['accepted']==g['accepted'] and hq['state']['cityRelief']['addedTriangles']==g['addedTriangles']

assert g['accepted']==src['proof']['accepted'] and g['counts']==src['proof']['counts'] and g['addedTriangles']==src['proof']['addedTriangles'] and g['counts']['spandrel']>=1
assert g['aperture']['rooms']==23 and g['aperture']['rays']==138 and g['aperture']['blocked']==0 and g['aperture']['negative']['tested'] and g['aperture']['negative']['blocked']
assert src['archClearance']['arches']==10 and src['archClearance']['rays']==90 and src['archClearance']['blocked']==0 and src['originalRNGExact'] and src['originalAuditExact']
assert g['crossOwner']['acceptedUnexpected']==0 and g['crossOwner']['rejected']
assert src['windingAudit']['invalidMeshes']==0 and src['windingAudit']['invalidEdges']==0 and src['windingAudit']['nonPositiveVolumes']==0 and src['windingAudit']['wrongCapNormals']==0
assert all(q['matingTrianglePairs']>0 and q['openEdges']==0 and q['windingErrors']==0 and q['capNormalErrors']==0 and not q['unexpected'] and q['supportHits']==q['samples'] and (not q['detachedTested'] or q['detached']==0)for q in g['records']if q['accepted'])
assert set(q['role']for q in g['records']if q['accepted'] and q['detachedTested'])==set(g['counts'])
assert all(v['shared'] and v['normal']for v in src['maps'])
keys=['architecture','surfaceDigest','bankCobbles','debrisGroundContacts','legacyMaps','materialHashes','windows','masonry','clockTerrain','clockPier','clockRubble','asset','cableSource','tramArt','tramArtMaps']
protected={k:a.get(k)==b.get(k)for k in keys};assert all(protected.values()),protected
assert a['localContrast']['warm']['receivers']==b['localContrast']['warm']['receivers']
assert {k:v for k,v in a['wetBounce'].items()if k!='tested'}=={k:v for k,v in b['wetBounce'].items()if k!='tested'}
assert a['weather']['roofRain']['narrowAudit']['mismatches']==0
assert a['route']==b['route'] and a['route']['collisionHits']==0 and a['route']['samples']==551 and on['route']['displacement']>.05 and not on['route']['contact']
inv=a['newMaterialInventory'];assert inv and all(q['albedo']['w']==q['albedo']['h']==q['normal']['w']==q['normal']['h']==768 for q in inv)
def img(n):return np.asarray(Image.open(n).convert('RGB'),np.float64)
def metric(xn,yn):
 x,y=img(xn),img(yn);assert x.shape==y.shape
 d=abs(x-y);mx=gaussian_filter(x,(1.5,1.5,0));my=gaussian_filter(y,(1.5,1.5,0));vx=gaussian_filter(x*x,(1.5,1.5,0))-mx*mx;vy=gaussian_filter(y*y,(1.5,1.5,0))-my*my;c=gaussian_filter(x*y,(1.5,1.5,0))-mx*my;s=((2*mx*my+6.5025)*(2*c+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225))
 return {'ssim':float(s.mean()),'mae':float(d.mean()),'changedAny':int(np.any(d>0,axis=2).sum()),'changed3':int((d.max(axis=2)>=3).sum()),'pixels':int(x.shape[0]*x.shape[1])}
def semantic(n):
 x=img(n+'-semantic.png');return{'clock':(x[:,:,2]>180)&(x[:,:,0]<50)&(x[:,:,1]<50),'kiosk':(x[:,:,1]>180)&(x[:,:,0]<50)&(x[:,:,2]<50),'tram':(x[:,:,0]>180)&(x[:,:,1]<50)&(x[:,:,2]<50),'city':(x[:,:,0]>180)&(x[:,:,1]>180)&(x[:,:,2]<50)}
x0,x1=semantic('off'),semantic('on');semPreserve={k:{'old':int(x0[k].sum()),'new':int(x1[k].sum()),'changed':int(np.logical_xor(x0[k],x1[k]).sum())}for k in x0};assert all(semPreserve[k]['changed']==0 for k in ('clock','kiosk','tram'))
# Fixed actual source pixel regions. Existing cold aperture contract unchanged; independent lower
# city ROI declared before final native frame, not an acceptance mask.
regions={'cold_city_aperture':next(q['candidate_bbox']for q in f['semantic_regions']if q['id']=='cold_city_aperture'),'lower_waterfront_city':[.43,.34,.72,.58]}
houses={x['id']:x['tier']for x in a['architecture']['hillCity']['houses']}
def tier(name):
 if name.startswith('terraced city house '):return houses.get(int(name.split()[-1]),None)
 if name=='hilltop civic dome':return houses.get(221,3)
 if name.startswith('hillside terrace '):return int(name.split()[-1])
 if name.startswith('cypress silhouette '):return int(name.split()[-1])%4
 if name=='distant waterfront masonry colonnade':return 0
 return None
def layer(mode,view,box):
 ident=img(mode+'-'+view+'-city-id.png');depth=img(mode+'-'+view+'-city-depth.png')[:,:,0];H,W=depth.shape;X0,Y0,X1,Y1=[int(round(q*d))for q,d in zip(box,(W,H,W,H))];ix=ident[Y0:Y1,X0:X1];dx=depth[Y0:Y1,X0:X1];colors=r[mode]['layer'][view]['colors']['colors'];rows=[]
 bounds=src['ownerBoundsBefore' if mode=='off' else 'ownerBoundsAfter'];camera=np.array([.20,1.48,8.45] if view=='hero' else [.10,1.52,-17.]);yaw,pitch=(-.055,.034) if view=='hero' else (.02,.02);forward=np.array([math.sin(yaw)*math.cos(pitch),math.sin(pitch),-math.cos(yaw)*math.cos(pitch)])
 rawExact=0;discardDepth=0;discardSmall=0
 for name,color in colors.items():
  m=np.all(ix==np.array(color),axis=2);n0=int(m.sum());rawExact+=n0
  if n0==0:continue
  b=bounds[name];corners=np.array(list(itertools.product(*zip(b['min'],b['max']))));expected=np.clip((corners-camera)@forward/90*255,0,255);lo,hi=float(expected.min()),float(expected.max())
  # Independent actual source bounds reject accidental exact-palette MSAA colors at a physically
  # impossible depth. Retain raw/discarded counts, then require 8 depth-consistent native pixels.
  m=m&(dx>=lo-2)&(dx<=hi+2);n=int(m.sum());discardDepth+=n0-n
  if n<8:discardSmall+=n;continue
  vals=dx[m];rows.append({'owner':name,'tier':tier(name),'rawExactOwnerPalettePixels':n0,'nativeVisiblePixels':n,'discardedImpossibleDepthPixels':n0-n,'actualSourceBoundDepthCode':[lo,hi],'depthCodeMedian':float(np.median(vals)),'depthCodeMin':float(vals.min()),'depthCodeMax':float(vals.max()),'approxViewDepthM':float(np.median(vals)*90/255),'clippedDepthPixels':int((vals==255).sum())})
 tiers={}
 for q in rows:tiers[str(q['tier'])]=tiers.get(str(q['tier']),0)+q['nativeVisiblePixels']
 if not rows:raise AssertionError('native owner ID palette did not match actual pixels')
 return {'roi':box,'rawExactPalettePixels':rawExact,'discardedDepthInconsistentPixels':discardDepth,'discardedBelow8ConsistentPixels':discardSmall,'minimumVisibleOwnerPixels':8,'owners':rows,'visibleOwnerCount':len(rows),'tierPixels':tiers,'visibleTierCount':len(tiers),'depthCodeRange':[min(q['depthCodeMin']for q in rows),max(q['depthCodeMax']for q in rows)],'scope':'actual native owner colors exact-match pixels, checked against independent actual source owner bounding-box view-depth interval +/-2 quantized code tolerance, >=8 consistent pixels; raw/depth-inconsistent/tiny counts retained. No frozen mask changes. Same native depth shader (quantized/clipped -viewZ/90).'}
layers={n:{view:{mode:layer(mode,view,box)for mode in ['off','on']}for view in ('hero','deep')}for n,box in regions.items()}
# Existing cold-aperture multi-tier visibility must remain, not substitute number of new meshes.
for view in ('hero','deep'):
 old=layers['cold_city_aperture'][view]['off'];new=layers['cold_city_aperture'][view]['on'];assert set(old['tierPixels'])<=set(new['tierPixels']), (view,old['tierPixels'],new['tierPixels'])
diff={n:metric('on-'+n+'.png','off-'+n+'.png')for n in ('hero','deep','close','palace-macro','colonnade-macro')};assert diff['hero']['changed3']>100 and diff['deep']['changed3']>1000 and diff['palace-macro']['changed3']>1000 and diff['colonnade-macro']['changed3']>1000
refPath='../drowned-city-reference-round16/private/IMG_7683(2).jpeg';oldSem=semantic_masks(refPath,'off-hero.png',f['semantic_regions']);newSem=semantic_masks(refPath,'on-hero.png',f['semantic_regions']);globalLight=compare_light(photo(refPath),photo('on-hero.png'),f['frozen_light_tolerances']);assert set(newSem[1])<=set(oldSem[1]) and not globalLight['flags']
ev=lambda f:{'path':f,'sha256':sha(f)};sources=[]
for z in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair']]:
 n=z['source_id'];d=source_differential('.',z|{'fixed_camera_time_exposure':True,'on':ev('on-hero.png'),'off':ev('on-'+n+'-off.png')});d['exactReon']=on['pairs'][n]['exact'];assert not d['flags'] and d['exactReon'];sources.append(d)
warm=source_differential('.',lc['warm']|{'fixed_camera_time_exposure':True,'on':ev('on-hero.png'),'off':ev('on-warm-off.png')});assert not warm['flags'] and warm['outside_pixels']==0 and on['pairs']['warm']['exact'] and on['pairs']['warmNegative']['offExact'] and on['pairs']['warmNegative']['onExact']
def winmask(label):
 x=img('on-windows-'+label+'-on.png');y=img('on-windows-'+label+'-off.png');n=img('on-windows-'+label+'-water-mask.png');H,W=x.shape[:2];chg=np.max(abs(x-y),axis=2)>=3;m=np.zeros((H,W),bool)
 for z in on['windowLocal'][label]['projection']:
  x0,y0,x1,y1=z['bbox'];x0=max(0,int(np.floor(x0))-4);y0=max(0,int(np.floor(y0))-4);x1=min(W,int(np.ceil(x1))+5);y1=min(H,int(np.ceil(y1))+5)
  if x0<x1 and y0<y1:m[y0:y1,x0:x1]=True
 water=binary_dilation((n[:,:,1]>205)&(n[:,:,1]>n[:,:,0]+55)&(n[:,:,1]>n[:,:,2]+55),iterations=3)
 return {'changed':int(chg.sum()),'outside':int((chg&~(m|water)).sum()),'actualProjectionCount':len(on['windowLocal'][label]['projection']),'exact':on['windowLocal'][label]['exact']}
windows={n:winmask(n)for n in ('hero','close')};assert all(v['changed']>40 and v['outside']==0 and v['exact']for v in windows.values())
for n in ('rain','fog'):assert on['pairs'][n]['changed'] and on['pairs'][n]['exact']
opt={n:metric('on-'+n+'.png','hq-'+n+'.png')for n in ['hero','deep','close','palace-macro','colonnade-macro']+[f'palace-side-{i}'for i in range(6)]};assert min(v['ssim']for v in opt.values())>=.995,opt
for q in (on,hq,portrait):assert q['orbit']['returned'] and len(set(q['orbit']['side']))==6
for q in (on,portrait):assert q['touch']['returned'] and len(set(q['touch']['sides']))==6
rain={k:{'old':b['weather']['roofRain'][k],'new':a['weather']['roofRain'][k],'exact':b['weather']['roofRain'][k]==a['weather']['roofRain'][k]}for k in ('triangles','objects','blocked','openWater','otherSolid','drips','narrowAudit','anchors')}
out={'scope':'Independent R17 original architectural city relief and water-front structural depth source on exact R16, not owner parity','base':{'pr':407,'head':'d984ba6f7d7db6f6a77f488e2fbe031dbd295db6','compactSHA256':sha('R16-immutable-compact.html')},'board':{'revision':74,'commit':'22654e23746eedcba0d3de6664691e78456b8620','blob':'df6e678aa9b862236e8753ed5cd9ce6cd2ae449d','claim':'dot-a02-city-depth-r17-20261228'},'artifact':{n:{'bytes':(p/('Drowned-City-Surface-Forge-'+n+'.html')).stat().st_size,'sha256':sha('Drowned-City-Surface-Forge-'+n+'.html')}for n in ('compact','hq')},'source':g,'sourceAudit':{'originalRNGExact':src['originalRNGExact'],'originalAuditExact':src['originalAuditExact'],'originalRNGCalls':src['originalRNGCalls'],'archClearance':src['archClearance'],'windingAudit':src['windingAudit'],'sourceTextureIdentity':True},'sourceOffExactR16HeroDeepClose':True,'freshReonExactHero':True,'semanticSilhouettePreservation':semPreserve,'actualNativePerOwnerLayers':layers,'actualArtDiff':diff,'localArtObservation':'Initial dark checker appliqués rejected in actual deep native frame; source palette continuity and irregular continuous masonry courses selected. Lower formerly skeletal open waterfront arches now have six real thick supported spandrels above old ring, not through apertures; radial wedges and pier courses provide visible material stratum. Upper city silhouettes, broad atmospheric layering, roof/plaster detail and cypress shapes remain different from reference. No full artistic parity claim.','protectedRuntimeKeys':protected,'newActualMaterialInventory':inv,'semantic':{'before':oldSem,'after':newSem,'globalLight':globalLight,'unchangedThresholds':True},'frozenSourceMasks':sources,'warm':warm,'windows':windows,'rainRebuild':rain,'fogSourceExactReturn':True,'sourceAtlas':opt,'route':{'old':b['route'],'new':a['route'],'keyboard':on['route']},'inspection':{k:{'orbit':r[k]['orbit'],'touch':r[k]['touch']}for k in ('on','hq','portrait')},'cost':{'artifactBytesAdded':(p/'Drowned-City-Surface-Forge-compact.html').stat().st_size-(p/'R16-immutable-compact.html').stat().st_size,'staticBefore':b['staticBatch'],'staticAfter':a['staticBatch'],'cityBefore':b['cityBatch'],'cityAfter':a['cityBatch'],'addedVertices':g['addedVertices'],'addedTriangles':g['addedTriangles'],'newTextureAllocations':0},'nativeFrames':sum(len(q['frames'])for q in r.values()),'zeroNativeErrorsAndExternalHTTP':True,'criteria':{'C10':{'status':'NEEDS_REWORK','scopedPositive':'Actual independently closed radial waterfront voussoirs and preserved source arc apertures; full intrados/geometry-overlay art still open.'},'C16':{'status':'NEEDS_REWORK','scopedPositive':'Distinct original front facade relief families and 4 existing tier architecture preserved; full roof varied silhouette reference still open.'},'C17':{'status':'NEEDS_REWORK','scopedPositive':'Six thick structurally attached spandrels integrate skeletal colonnade plus actual radial/pier detail into waterfront architecture; 10 real source arc openings clear, full road/city layout parity open.'},'C18':{'status':'NEEDS_REWORK','scopedPositive':'All 23 physical rooms and 138 aperture rays preserved; actual isolated local source A/B, not new window art coverage.'},'C19':{'status':'NEEDS_REWORK','scopedPositive':'Actual native per-owner depth layers and near/far views, matched Atlas; full new distance-adaptive LOD and artistic hierarchy open.'},'C20':{'status':'NEEDS_REWORK','scopedPositive':'Original irregular closed masonry edges and individual depths; full damage history/asymmetry still open.'}},'limits':['no full all85 artistic acceptance or owner preview','source geometry local actual edge/triangle surface contacts and aperture rays, not world dynamic closed-volume containment','no new roof silhouette complex generator, cumulative city still too flat vs reference','physical iPhone Safari and hardware FPS untested','all inherited material flags remain honest']}
json.dump(out,open('artifact-manifest-city-depth-r17.json','w'),indent=2)
print(json.dumps({'artifact':out['artifact'],'sourceCounts':g['counts'],'nativeFrames':out['nativeFrames'],'diff':diff,'silhouettes':semPreserve,'layerCounts':{n:{v:{m:{k:x[k]for k in ('visibleOwnerCount','visibleTierCount','tierPixels','depthCodeRange')}for m,x in z.items()}for v,z in y.items()}for n,y in layers.items()},'optMin':min(v['ssim']for v in opt.values()),'flags':newSem[1],'windows':windows,'warm':warm,'cost':out['cost']},indent=2))
