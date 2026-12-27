import sys,json,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
sys.path.insert(0,'../drowned-city-reference-round5/qa')
from visual_diagnostics import summary
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgb(p):return np.asarray(Image.open(p).convert('RGB'),np.float64)
def metric(a,b):
 a,b=rgb(a),rgb(b);assert a.shape==b.shape;d=np.abs(a-b)
 x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y
 ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))
 return {'ssim':float(ss.mean()),'mae':float(d.mean()),'maxDiff':float(d.max()),'changedPixels':int(np.any(d>0,axis=2).sum()),'pixels':int(d.shape[0]*d.shape[1])}
def cropped(p,b):
 im=Image.open(p).convert('RGB');w,h=im.size;im=im.crop((int(w*b[0]),int(h*b[1]),int(w*b[2]),int(h*b[3]))).resize((180,120),Image.Resampling.LANCZOS);a=np.asarray(im,dtype=float)/255
 return summary(a@np.array([.2126,.7152,.0722]))
p=json.load(open('legacy-native-proof.json'));q=json.load(open('../a02-std08-legacy-materials-v3/legacy-native-proof.json'));src=json.load(open('legacy-source-proof.json'));maps=json.load(open('legacy-map-proof.json'))
assert p['artifactSHA256']==sha('A02-STD08-Legacy-Material-Source.html');runs=p['runs'];c=runs['compact'];h=runs['hq'];base='../drowned-city-reference-round5';r5=json.load(open(base+'/proof-reference.json'))['compact']['state']['architecture']['railGrade']
def max_numeric_diff(a,b):
 if isinstance(a,dict):
  assert set(a)==set(b);return max([max_numeric_diff(a[k],b[k])for k in a]or[0])
 if isinstance(a,list):
  assert len(a)==len(b);return max([max_numeric_diff(x,y)for x,y in zip(a,b)]or[0])
 if isinstance(a,(int,float)) and not isinstance(a,bool):return abs(a-b)
 assert a==b;return 0
matched=[];forNear=[]
for k,v in h['frames'].items():
 assert v['pose']==c['frames'][k]['pose'];m=metric('hq-'+k+'.png','compact-'+k+'.png');m.update({'frame':k,'poseExact':True,'accepted':m['ssim']>=.995});matched.append(m)
 if '-near-' in k:forNear.append(m)
lossless=[]
for n in ['compact','hq']:
 if n in q['runs']:
  pairs=[(k,v['sha256']==q['runs'][n]['frames'][k]['sha256'])for k,v in runs[n]['frames'].items() if k in q['runs'][n]['frames']]
  lossless.append({'run':n,'matchedFrames':len(pairs),'byteIdentical':sum(v for _,v in pairs),'different':[k for k,v in pairs if not v]})
wet=[];micro=[]
for k,v in c['frames'].items():
 if k.endswith('-micro-reon'):
  on=k.replace('-micro-reon','');off=k.replace('-micro-reon','-micro-off');m=metric('compact-'+on+'.png','compact-'+off+'.png');m.update({'frame':on,'reonExact':v['sha256']==c['frames'][on]['sha256']});micro.append(m)
 elif k.endswith('-reon'):
  on=k.replace('-reon','');off=on.replace('-wet','-dry');m=metric('compact-'+on+'.png','compact-'+off+'.png');m.update({'frame':on,'reonExact':v['sha256']==c['frames'][on]['sha256']});wet.append(m)
rotate=[]
for n in ['stone-close','roof-close','rail-close']:
 for mode in ['base','new']:
  a=f'compact-{n}-{mode}-grazingA-wet.png';b=f'compact-{n}-{mode}-grazingB-wet.png';m=metric(a,b);m.update({'pose':n,'mode':mode});rotate.append(m)
# Private reference stills are real, but different camera/exposure. These are descriptive crops, no parity score.
reffolder=Path('../a02-std08-legacy-materials/private/stills');frames=json.load(open('private-reference-receipt.json'))
roles=[('limestone','IMG_7669','stone-close',[.25,.08,.72,.90]),('lime-shell','IMG_7668','plaster-close',[.40,.18,.68,.78]),('mortar','IMG_7669','arch-close',[.29,.15,.70,.80]),('roof-iron','IMG_7671','roof-close',[.37,.52,.86,.84]),('roof-paint-analogue','IMG_7672','roof-close',[.37,.52,.86,.84]),('rail-web','IMG_7671','rail-close',[.38,.69,.86,.94]),('rail-crown-analogue','IMG_7673','rail-close',[.38,.61,.85,.88]),('rail-wood-analogue','IMG_7674','sleeper-close',[.39,.31,.65,.86])]
diags=[]
for role,clip,pose,b in roles:
 ref=reffolder/(clip+'-mid.png');diags.append({'role':role,'clip':clip,'referenceStillSHA':sha(ref),'referenceSemanticCrop':[.10,.08,.90,.91],'candidateCrop':b,'scope':'descriptive only: different geometry/camera/exposure, no similarity score','reference':cropped(ref,[.10,.08,.90,.91]),'base':cropped('compact-'+pose+'-base-neutral-wet.png',b),'new':cropped('compact-'+pose+'-new-neutral-wet.png',b)})
scope=[{'id':'M01','status':'needs-rework','reason':'nine role map inventory; AO/emission and every-scene full inventory not established'},{'id':'M02','status':'needs-rework','reason':'large weather fields/physical normal-derived microdetail, actual crops; owner macro physical layers still richer'},{'id':'M03','status':'scoped-native-observed','reason':'neutral stone/roof/rail distinct actual material variation; not whole-scene acceptance'},{'id':'M04','status':'scoped-native-observed','reason':'actual fixed-view grazing light change and roughness/metalness maps; not full optical calibration'},{'id':'M05','status':'scoped-native-observed','reason':'independent metric planar, rail arc/profile and sleeper longitudinal edge checks, immutable world-rest UV'},{'id':'M06','status':'needs-rework','reason':'corrosion fields original; full edge/joint semantic causality and physically chipped paint unproved'},{'id':'M07','status':'needs-rework','reason':'real preserved bevels and rotating normals; not every underside macro'},{'id':'M08','status':'scoped-native-observed','reason':'actual procedural micro ON/OFF re-on; source rest stable, multiple exact fixed views; no full world all-object orbit audit'},{'id':'M09','status':'needs-rework','reason':'metric continuity prevents per-block stamp; periodic tile recurrence not entirely eliminated'},{'id':'M10','status':'needs-rework','reason':'actual existing thin layer source preserved, sharper exposed texture; full physical erosion depth not newly modelled'},{'id':'M11','status':'needs-rework','reason':'only selected iron steel, not whole multi-metal inventory'},{'id':'M13','status':'needs-rework','reason':'actual longitudinal sleeper UV, wood grain; owner bark analogue not actual railway sleeper etalon'},{'id':'M14','status':'blocked-evidence','reason':'no independent exact close glass owner reference; generic original dirt/alpha, no physical source optics closure'},{'id':'M15','status':'needs-rework','reason':'local wet-line shader actual A/B and above-water negative; full real flow contact not tested'},{'id':'M16','status':'needs-rework','reason':'local wetness and dark joints, no complete cross-material chemical transfer'},{'id':'M18','status':'scoped-native-observed','reason':'separate generated map hashes and native fixed rotating-light frames; source only'},{'id':'Q07','status':'needs-rework','reason':'shared exact maps lossless storage, lower resolution closer frames fail'},{'id':'Q08','status':'needs-rework','reason':'native matched HQ/compact per pose, lower-res fail-closed and retained HQ; no full scene regression'}]
resident={k:{'bytes':sum(x['bytes']for x in v['state']['residentTextures']),'removedRetainedCPUBytes':17*v['size']**2*4,'scope':'raw source texture arrays only; not GPU allocation or whole HTML memory'}for k,v in runs.items()}
out={'scope':'independent STD08 legacy material source only, not R7/full V2 or 85 acceptance','status':'NEEDS_REWORK','artifact':{'sha256':p['artifactSHA256'],'bytes':Path('A02-STD08-Legacy-Material-Source.html').stat().st_size},'referenceProvenance':frames,'sourceCPU':[{'seed':x['seed'],'geometryExact':x['geometryExact'],'targets':x['targets'],'updated':x['updated'],'triangles':x['triangles'],'uvVertices':x['uvVertices'],'metricUV':x['metricUV'],'restError':x['restError'],'continuity':x['continuity'],'roleCounts':x['roleCounts'],'railGradeExactR5Node':x['railGrade']==r5,'railGradeNodeVsR5MaxNumericDiff':max_numeric_diff(x['railGrade'],r5),'mapData':x['mapData']}for x in src],'separateMapProof':maps,'atlas':{'matched':matched,'minimumSSIM':min(v['ssim']for v in matched),'nearMinimumSSIM':min(v['ssim']for v in forNear),'allCloseAccepted':all(v['accepted']for v in matched),'nearAllAccepted':all(v['accepted']for v in forNear),'policy':'Fail closed for full 512 compact if any macro fails; keep 768 HQ for close; only individually passed near poses may use512 after later real integration','losslessAllocationVsV3':lossless,'resident':resident},'wetAB':wet,'microAB':micro,'rotatingLight':rotate,'descriptiveReferenceCropMetrics':diags,'native':{k:{'railGradeExactR5':v['state']['railGrade']==r5,'readyMs':v['readyMs'],'frames':len(v['frames']),'errors':v['errors'],'external':v['external'],'poses':v['state']['poses']}for k,v in runs.items()},'partialSourceCriteria':scope,'full85Status':'BLOCKED_EVIDENCE: independent material source not final integrated scene; all 85 owner conditions remain unresolved until final integration and artistic review','limitations':['Do not claim old R5 V2 stone/rail/roof flags cleared; source model material macros still below reference and full native scene untested','No raw private video or frame in archive','No physical iPhone, GPU FPS, GPU memory measurement','R5 source fixture exact geometry and maps but not full R5 lighting/water/worldWeather playback','No new collision, hydrodynamic, full game or full object orbit test; no R6/R7 modification','Source material normal relief, not new geometry for microchips; no exact rail-head/glass close owner reference']}
json.dump(out,open('legacy-art-receipt.json','w'),indent=2)
print(json.dumps({'atlas':out['atlas'],'wet':wet,'micro':micro,'native':{k:{'errors':v['errors'],'external':v['external'],'frames':len(v['frames'])}for k,v in runs.items()},'railExact':[x['railGrade']==r5 for x in src]},indent=2))
