from pathlib import Path
import json,hashlib,numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
p=Path('.');sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
def arr(f):return np.asarray(Image.open(f).convert('RGB'),np.float64)
def metric(a,b):
 x,y=arr(a),arr(b);assert x.shape==y.shape
 d=np.abs(x-y);mx=gaussian_filter(x,(1.5,1.5,0));my=gaussian_filter(y,(1.5,1.5,0));vx=gaussian_filter(x*x,(1.5,1.5,0))-mx*mx;vy=gaussian_filter(y*y,(1.5,1.5,0))-my*my;c=gaussian_filter(x*y,(1.5,1.5,0))-mx*my
 s=((2*mx*my+6.5025)*(2*c+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225))
 return {'ssim':float(s.mean()),'mae':float(d.mean()),'changedAny':int(np.any(d>0,axis=2).sum()),'changed3':int((d.max(axis=2)>=3).sum()),'pixels':int(x.shape[0]*x.shape[1])}
src=json.load(open('source-test.json'));raw=json.load(open('native-proof.json'));runs={r['spec']['id']:r for r in raw};assert set(runs)=={'source','compact','hq','portrait','base'}
hq=json.load(open('hq-macro-proof.json'));assert not hq['errors'] and not hq['external']
assert all(not r['errors']and not r['external']for r in raw)
assert src['exactRestore'] and src['exactReapply'] and src['untouchedExact'] and src['audit']['allClosed'] and src['audit']['changedMeshCount']==177
assert src['rayAudit']['outwardOver1mm']==0 and src['rayAudit']['maxOutward']<1e-5 and src['seam']['stripMaxDelta']<1e-5 and src['seam']['neighborGapDelta']==0
assert src['aperture']['openClear']==src['aperture']['openChecks']==70 and src['aperture']['solidBlocked']==src['aperture']['solidChecks']==10
base=runs['base']['state'];cmp=runs['compact']['state'];source=runs['source']['state']
oldOrbit=json.load(open('../drowned-city-reference-round11/orbit-native-r11.json'));
for n,v in runs.items():
 expect=oldOrbit['hq']['state']['architecture'] if n=='hq' else base['architecture'];assert v['state']['architecture']==expect,n
for k in ('route','surfaceDigest','contacts','legacyMaps','wetBounce'):
 assert all(v['state'][k]==base[k]for v in raw),(k,[n for n,v in runs.items()if v['state'][k]!=base[k]])
assert len(base['architecture'])==27
assert all(v['state']['closedMasonry']['boundaryEdges']==0 and v['state']['closedMasonry']['invalidVertices']==0 for v in raw)
assert all(v['state']['masonry']['allClosed'] and v['state']['masonry']['counts']==src['audit']['counts'] for n,v in runs.items()if n!='base')
assert all(runs['source']['pairs'][n]['changed']and runs['source']['pairs'][n]['exact'] for n in ('hero','near','arch'))
sourcePairs={n:metric('source-'+n+'-on.png','source-'+n+'-off.png')for n in ('hero','near','arch')};assert all(v['changed3']>100 for v in sourcePairs.values())
oldExact=metric('source-hero-off.png','../drowned-city-reference-round11/unbatched-hero.png');assert oldExact['changedAny']==0
assert sha('R11-immutable-compact.html')=='8e9fa54336b57fb9ec638b1d61a8957ae64bc5235f9ffbb17d84b9c4e12366b1'
nativeBase={n:metric('base-'+n+'.png','compact-'+n+'.png')for n in ('hero','near','arch')}
opt={'hqCompact':{n:metric('hq-'+n+'.png','compact-'+n+'.png')for n in ('hero','near','arch')},'sourceUnbatchCompact':{n:metric('source-'+n+'.png','compact-'+n+'.png')for n in ('hero','near','arch')}}
assert min(v['ssim']for v in opt['hqCompact'].values())>=.995 and min(v['ssim']for v in opt['sourceUnbatchCompact'].values())>=.999
macro={}
for k,q in runs['source']['macro'].items():
 row={}
 for light in ('lit','neutral','rotated'):
  assert q['0'][0][light]==q['0'][1][light] and q['1'][0][light]==q['1'][1][light]
  row[light]={'sourceAB':metric(f'source-{k}-0-0-{light}.png',f'source-{k}-1-0-{light}.png'),'hqCompact':metric(f'hqmacro-{k}-{light}.png',f'source-{k}-1-0-{light}.png')}
  assert row[light]['sourceAB']['changed3']>100 and row[light]['hqCompact']['ssim']>=.995,(k,light,row[light])
 macro[k]=row
for n in ('compact','portrait'):
 q=runs[n]['touch'];assert q and q.get('returned') and len(set(q['sides']))==6
assert cmp['staticBatch']==base['staticBatch'];assert cmp['cityBatch']['after']==base['cityBatch']['after'] and cmp['cityBatch']['triangles']-base['cityBatch']['triangles']==src['audit']['trianglesAfter']-src['audit']['trianglesBefore']
rain={k:{'base':base['weather']['roofRain'][k],'candidate':cmp['weather']['roofRain'][k],'exact':base['weather']['roofRain'][k]==cmp['weather']['roofRain'][k]}for k in ('triangles','roofTriangles','glassTriangles','objects','blocked','openWater','otherSolid','drips','narrowAudit','anchors')}
assert all(rain[k]['exact']for k in rain if k not in ('triangles','roofTriangles'))
assert rain['triangles']['candidate']-rain['triangles']['base']==src['audit']['trianglesAfter']-src['audit']['trianglesBefore']
refs={k:sha('../a02-std08-legacy-materials/private/'+k+'.mp4')for k in ['IMG_7667','IMG_7668','IMG_7669']}
criteria={k:{'status':'NEEDS_REWORK','observed':ob}for k,ob in {
'C09':'103 actual directional mineral cap spalls, 26 physical lime tears, closed stone and actual near/close; inherited material and complete artistic detail incomplete.',
'C10':'48 genuine arch cap pockets, original voussoir profile, 70/70 open passage plus solid controls; full ring/silhouette and seam art incomplete.',
'C15':'Selected first two pier masonry physically aged; capital geometry unchanged; reference capital detail open.',
'M02':'Real several centimeter depth variation plus original full768 source map/micro shader; full microtexture fidelity unapproved.',
'M06':'Localized physical mineral erosion and through-shell tears, no outward geometry/global paint; complete causal damage across all classes open.',
'M10':'Original mineral base visible at 26 new closed annular shell holes; inherited rectangular shell outlines/material softness remain.'
}.items()}
out={'scope':'Independent R11 derivative actual physical near masonry; no R12/main/GPT/other scene changes; no owner parity','artifact':{n:{'bytes':(p/('Drowned-City-Surface-Forge-'+n+'.html')).stat().st_size,'sha256':sha('Drowned-City-Surface-Forge-'+n+'.html')}for n in ('compact','hq')},'base':{'pr':392,'head':'8cdcd244b60a90f3e7520733698001c944c4bf6f','compactSHA256':sha('R11-immutable-compact.html')},'board':{'revision':58,'commit':'2c35f455f789cc6d45cb49164139ef83d43870a6','blob':'e8d0babbdcbcf645f83853378b55753ff49f5aef','claim':'dot-a02-masonry-layer-20261228'},'source':{'counts':src['audit']['counts'],'records':len(src['audit']['records']),'bytes':src['bytes'],'trianglesBefore':src['audit']['trianglesBefore'],'trianglesAfter':src['audit']['trianglesAfter'],'verticesBefore':src['audit']['verticesBefore'],'verticesAfter':src['audit']['verticesAfter'],'allClosed':src['audit']['allClosed'],'allRemovedTriNegatives':all(v['negativeBoundary']==3 for v in src['audit']['records']),'maxLegacyRestError':max(v['restError']for v in src['audit']['records']),'maxRetainedAttributesError':max(max(v['retainedExact'].values())for v in src['audit']['records']),'ray':{k:v for k,v in src['rayAudit'].items()if k!='rows'},'seam':{k:v for k,v in src['seam'].items()if k!='samples'},'aperture':{k:v for k,v in src['aperture'].items()if k!='pairs'},'skips':src['audit']['skipped'],'sourceRestoreExact':src['exactRestore'],'reapplyExact':src['exactReapply'],'untouchedExact':src['untouchedExact'],'rejectedTrials':[{'reason':'offcenter re-triangulation overran old nonplanar source cap','maxOutwardMM':21.803710080646965,'outwardOver1mm':5346},{'reason':'centered pockets visually repetitive; revised physically constrained directional field','visualRejected':True}]},'native':{'frames':sum(len(v['frames'])for v in raw)+len(hq['frames']),'runs':{n:{'frames':len(v['frames']),'errors':v['errors'],'external':v['external']}for n,v in runs.items()},'sourceAB':sourcePairs,'sourceOffExactR11':oldExact,'sourceMacroABAndHQ':macro,'newVsExactR11Native':nativeBase,'touch':{n:runs[n]['touch']for n in ('compact','portrait')},'route':cmp['route'],'exactStateKeys':['architecture','route','surfaceDigest','contacts','legacyMaps','wetBounce'],'rain':rain,'fog':{'base':base['weather']['fog'],'candidate':cmp['weather']['fog']},'optimization':opt,'staticBatchExact':cmp['staticBatch']==base['staticBatch'],'cityBatch':{'base':base['cityBatch'],'candidate':cmp['cityBatch']},'errors':0,'externalHTTP':0},'referenceHashes':refs,'criteria':criteria,'limits':['physical iPhone/hardware FPS not tested','added geometry costs; no GPU memory claim','new UV source projection can stretch at steep walls','14 invalid original shell thicknesses skipped','local source only, broader C09/C10/C15/M02/M06/M10 art unaccepted','rain geometry index recompute required on subsequent integration; actual independent pass recomputes correctly','owner85 gate remains closed; no user images']}
json.dump(out,open('artifact-manifest-masonry-layer.json','w'),indent=2)
print(json.dumps({'artifacts':out['artifact'],'nativeFrames':out['native']['frames'],'source':out['source'],'opt':opt,'scope':out['scope']},indent=2))
