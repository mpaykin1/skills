import json,sys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,binary_dilation
sys.path.insert(0,'../drowned-city-reference-round5/qa')
from art_acceptance import source_differential,sha,photo
from visual_diagnostics import compare
def ev(p):return {'path':p,'sha256':sha(p)}
def rgb(p):return np.asarray(Image.open(p).convert('RGB'),dtype=np.float64)
def metric(a,b,mask=None):
 x=rgb(a);y=rgb(b);assert x.shape==y.shape;d=np.abs(x-y);change=np.any(d>0,axis=2);mu=gaussian_filter(x,sigma=(1.5,1.5,0));nu=gaussian_filter(y,sigma=(1.5,1.5,0));v=gaussian_filter(x*x,sigma=(1.5,1.5,0))-mu*mu;w=gaussian_filter(y*y,sigma=(1.5,1.5,0))-nu*nu;c=gaussian_filter(x*y,sigma=(1.5,1.5,0))-mu*nu
 ss=((2*mu*nu+6.5025)*(2*c+58.5225))/((mu*mu+nu*nu+6.5025)*(v+w+58.5225))
 m={'ssim':float(ss.mean()),'mae':float(d.mean()),'changedPixels':int(change.sum()),'pixels':int(change.size)}
 if mask is not None:m.update({'waterChanged':int((change&mask).sum()),'outsideWaterChanged':int((change&~mask).sum()),'waterMaskPixels':int(mask.sum()),'waterMAE':float(d[mask].mean()) if mask.any() else 0.})
 return m
def normalmask(p):
 a=rgb(p);return (a[:,:,1]>205)&(a[:,:,1]>a[:,:,0]+55)&(a[:,:,1]>a[:,:,2]+55)
def normal_diag(p):
 a=rgb(p);mask=normalmask(p);h,w=mask.shape
 # fixed actual near/close image region and true rendered normal mask; projection and overlap matter.
 sl=(slice(int(h*.29),int(h*.93)),slice(int(w*.26),int(w*.76)));m=mask[sl];a=a[sl][:,:,[0,2]].astype(np.float64);H,W=m.shape;vals=[]
 for d in range(9,76,5):
  for dx,dy in [(d,0),(0,d),(d,d),(d,-d)]:
   y0=max(0,-dy);y1=min(H,H-dy);x0=max(0,-dx);x1=min(W,W-dx);over=m[y0:y1,x0:x1]&m[y0+dy:y1+dy,x0+dx:x1+dx]
   if over.sum()<300:continue
   x=a[y0:y1,x0:x1][over];y=a[y0+dy:y1+dy,x0+dx:x1+dx][over];x-=x.mean(axis=0);y-=y.mean(axis=0)
   den=np.sqrt((x*x).sum()*(y*y).sum());vals.append(float((x*y).sum()/max(1e-9,den)))
 return {'maskPixels':int(m.sum()),'nonlocalShifts':len(vals),'meanAbsCorrelation':float(np.mean(np.abs(vals)))if vals else None,'maxAbsCorrelation':float(max(np.abs(vals)))if vals else None,'scope':'actual projected normal image, fixed crop/mask; not infinite-world nonrepeat proof'}
p=json.load(open('natural-water-native-proof.json'));ab=json.load(open('natural-water-frozen-ab.json'));base=json.load(open('baseline-r5-water-proof.json'));source=json.load(open('water-source-audit.json'));r5=json.load(open('../drowned-city-reference-round5/proof-reference.json'))['compact']['state'];runs=p['runs'];c=runs['compact'];h=runs['hq'];port=runs['portrait'];f=json.load(open('frozen-art-contract-r5.json'))
pairs=[]
for q in f['source_pairs']+f['optics_pairs']:
 n=q['source_id'];a=source_differential('.',dict(q,fixed_camera_time_exposure=True,on=ev('ab-hero-on.png'),off=ev('ab-hero-'+n+'-off.png')));a['reonExact']=ab['pairs']['hero-'+n]['exact'];pairs.append(a)
nearMask=binary_dilation(normalmask('compact-near-debug-normal.png'),iterations=2);nearPairs=[]
for n in ['reflection','transmission','moon-glint','rain-impact']:
 z=metric('ab-near-on.png','ab-near-'+n+'-off.png',nearMask);z.update({'source':n,'reonExact':ab['pairs']['near-'+n]['exact']});nearPairs.append(z)
phase=[];hq=[]
for name in ['hero','near','close']:
 m=binary_dilation(normalmask('compact-'+name+'-debug-normal.png'),iterations=2)
 for t in [0,1.15,2.45,4.05]:
  k=name+'-'+f'{t:.2f}';q=metric('compact-'+k+'.png','hq-'+k+'.png');q['frame']=k;hq.append(q)
  if t!=1.15:phase.append({'pose':name,'time':t,**metric('compact-'+name+'-1.15.png','compact-'+k+'.png',m)})
diag=[]
for name in ['hero','near','close']:
 m=normalmask('compact-'+name+'-debug-normal.png');a=rgb('compact-'+name+'-debug-refraction.png');rg=(a[:,:,:2]/255-.5)/18.;valid=(a[:,:,2]>245)&m
 shift=rg*np.array([844,490]);q={'pose':name,'actualVisibleWaterPixels':int(m.sum()),'acceptedDepthRefractionPixels':int(valid.sum()),'acceptedFraction':float(valid.sum()/max(1,m.sum())),'shiftMaxXYpx':np.max(np.abs(shift[m]),axis=0).tolist()if m.any()else[0,0],'shiftMeanNormPx':float(np.mean(np.linalg.norm(shift[m],axis=1)))if m.any()else 0,'scope':'quantized shader debug RG/B output, actual depth-valid screen-space approximation'}
 q['R5Normal']=normal_diag('baseline-'+name+'-debug-normal.png');q['candidateNormal']=normal_diag('compact-'+name+'-debug-normal.png');diag.append(q)
ref='../drowned-city-reference-round5/private/IMG_7683(2).jpeg';regions=f['water_regions'];descriptive={'R5':compare(ref,'baseline-hero-1.15.png',regions),'candidate':compare(ref,'ab-hero-on.png',regions)}
# Reject exploratory darker or gel variants; all use actual frozen preview, no fabricated art scoring.
for tag,path in [('rejected_v1_gel','../a02-std09-natural-water/preview-hero.png'),('rejected_v2_overAA','../a02-std09-natural-water-v2/preview-hero.png'),('rejected_v3_dark','../a02-std09-natural-water-v3/preview-hero.png')]:
 descriptive[tag]=compare(ref,path,regions)
keep=['architecture','surfaceDigest','plateStats','clockPierContact','clockRubbleContact','propDetails','debrisGroundContacts','bankCobbles','route','closedMasonryAudit','weatherRestVertices','worldWeatherMaterialCount','cityBatch','staticBatch']
protected={x:r5.get(x)==c['state'].get(x)for x in keep}
outside=metric('baseline-hero-1.15.png','ab-hero-on.png',binary_dilation(normalmask('compact-hero-debug-normal.png')|normalmask('baseline-hero-debug-normal.png'),iterations=3))
def pctl(a):
 a=a[1:] or a
 return {'samples':len(a),'p50_ms':float(np.percentile(a,50))if a else None,'p95_ms':float(np.percentile(a,95))if a else None}
timing={k:{'reflection':pctl(v['water']['state']['reflectionSamples']),'transmission':pctl(v['water']['state']['transmissionSamples']),'target':v['water']['state']['depthTarget'],'reflectionTarget':v['water']['state'].get('reflectionTarget')}for k,v in runs.items()}
impact=[{'time':t,**metric('ab-impact-base-'+f'{t:.2f}'+'.png','ab-impact-on-'+f'{t:.2f}'+'.png',nearMask)}for t in [1.15,1.34,1.66]]
rows=[{'id':'W01','status':'needs-rework','reason':'actual depth+color receiver and preserved bed; no full ray intersection/shoreline simulation'},{'id':'W02','status':'scoped-native-observed','reason':'actual Fresnel and depth near/far diagnostic, camera-dependent optical variation; not full world'},{'id':'W03','status':'needs-rework','reason':'aperiodic packet field and actual multiple phases; no full fluid boundary solver or exact close owner macro'},{'id':'W04','status':'needs-rework','reason':'actual moon/kiosk direct half-vectors and planar A/B, descriptive silver detail improves, booth edge still below R5/ref'},{'id':'W05','status':'needs-rework','reason':'actual fragmented planar reflection and local ripples, broad near source reflection still visually simplified'},{'id':'W06','status':'needs-rework','reason':'actual depth constrained local damping, existing waterline contacts preserved, no full exact water-object section physics'},{'id':'W07','status':'needs-rework','reason':'contact attenuation from existing AABBs plus depth, no full collision/fluid solver'},{'id':'W08','status':'needs-rework','reason':'existing actual submerged rubble/rails preserved and visible through receiver, large floor plates remain simpler than reference'},{'id':'W09','status':'scoped-native-observed','reason':'seven existing frozen masks and exact source re-on, separate near A/B'},{'id':'Q01','status':'scoped-native-observed','reason':'exact reference hash and baseline/candidate frozen native comparisons, no visual similarity claim'},{'id':'Q03','status':'needs-rework','reason':'actual near/far/close/portrait phases, not full integrated R7/R8 walkthrough'},{'id':'Q07','status':'needs-rework','reason':'actual matched frame comparator, no additional GPU memory/fps claim'},{'id':'Q08','status':'needs-rework','reason':'HQ/compact actual matched frame checks scoped source; full final integrated visual regression pending'}]
receipt={'scope':'independent STD09 optics source only; not R7/R8, no full STD09 or all85','status':'NEEDS_REWORK','artifact':{k:{'sha256':v['artifactSha256'],'readyMs':v['readyMs'],'frames':len(v['frames']),'errors':v['errors'],'external':v['external']}for k,v in runs.items()},'baseline':{'sha256':base['artifactSha256'],'nativeFrameCount':len(base['frames']),'errors':base['errors'],'external':base['external']},'referenceSHA256':sha(ref),'sourceAudit':source,'sourcePairs':pairs,'nearPairs':nearPairs,'actualFramePhases':phase,'HQCompact':hq,'HQCompactMinimumSSIM':min(v['ssim']for v in hq),'HQCompactGate':{'threshold':.995,'heroMin':min(v['ssim']for v in hq if v['frame'].startswith('hero')),'nearMin':min(v['ssim']for v in hq if v['frame'].startswith('near')),'closeMin':min(v['ssim']for v in hq if v['frame'].startswith('close')),'universalCompactAccepted':all(v['ssim']>=.995 for v in hq),'policy':'fail closed: preserve HQ close proof; lower 512 accepted only measured hero/near; no full dynamic LOD implementation'},'refractionNativeDiagnostic':diag,'descriptive':descriptive,'protectedR5State':protected,'outsideWaterDifferenceVsR5':outside,'controlledImpactAtSameTime':impact,'controlledImpactClearExact':ab['impactClearExact'],'frozenABProof':{'artifactSHA256':ab['artifactSha256'],'errors':ab['errors'],'external':ab['external'],'pairs':ab['pairs']},'chronologicalCacheNuance':{'hero':metric('compact-hero-1.15.png','ab-hero-on.png'),'near':metric('compact-near-1.15.png','ab-near-on.png'),'reason':'phase frame after t0 preserved R5 camera/source/material receiver cache; frozen AB baseline explicitly refreshes at same1.15 before initial ON'},'timing':timing,'portraitTaps':port.get('taps',[]),'partialSourceCriteria':rows,'full85Status':'BLOCKED_EVIDENCE: independent material source not final integrated scene; owner acceptance pending','limits':['Water material flag remains NEEDS_REWORK; no independent exact water-close owner macro','No physical iPhone, GPU FPS or GPU memory measurement; ALU cost increased','Approximate screen-space Snell/Beer Lambert and contact damping, not full traced refraction/flow solver','Below-water receiver cached by camera/source/material; moving underwater objects not fully verified','Controlled impact same-time A/B in three chosen phases only; no full all-world hydrodynamic proof','Private owner reference/preview images not published; actual source frame hashes only']}
json.dump(receipt,open('natural-water-art-receipt.json','w'),indent=2)
print(json.dumps({'sourcePairs':pairs,'minSSIM':receipt['HQCompactMinimumSSIM'],'protected':protected,'refraction':diag,'outsideWater':outside,'impact':impact,'timing':timing},indent=2))
