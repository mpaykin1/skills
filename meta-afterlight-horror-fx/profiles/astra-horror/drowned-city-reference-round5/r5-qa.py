from pathlib import Path
import sys,json,hashlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0,'qa')
from art_acceptance import evaluate,photo,sha,semantic_masks,source_differential,compare_light
from visual_diagnostics import compare as detail_compare
root=Path('.');ref=Path('private/IMG_7683(2).jpeg');prior=Path('private/IMG_7685.jpeg')
def ev(p):return {'path':str(p),'sha256':sha(p)}
def metric(a,b):
 a=np.asarray(Image.open(a).convert('RGB'),np.float64);b=np.asarray(Image.open(b).convert('RGB'),np.float64);assert a.shape==b.shape
 x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y
 ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225));return {'ssim':float(ss.mean()),'mae':float(np.mean(np.abs(a-b))),'changedPixels':int(np.any(a!=b,axis=2).sum()),'pixels':int(a.shape[0]*a.shape[1])}
m=json.load(open('frozen-art-contract-r5.json'));a=json.load(open('water-native-proof-r5.json'));run=json.load(open('proof-reference.json'));batch=json.load(open('batch-touch-proof.json'))
opt={'hq_vs_compact':[metric('hq-ref-%d.png'%i,'compact-ref-%d.png'%i)for i in range(3)],'near_batch_gate':metric('batch-default.png','batch-near-unbatched.png')}
json.dump(opt,open('pixel-proof-r5.json','w'),indent=2)
pairs=[]
for p in m['source_pairs']:
 n=p['source_id'];pairs.append({**p,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev('hero-'+n+'-off.png'),'reon_exact':a['pairs'][n]['restored']})
op=[]
for p in m['optics_pairs']:
 n=p['source_id'];d=source_differential('.', {**p,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev('hero-'+n+'-off.png')});op.append({**d,'reon_exact':a['optics'][n]['restored']})
material_rows=[
 ('stone','macro-stone-neutral.png','needs-rework','R4 actual full-height clothed arch pier retained. Wetline localized below water; physical stone microtexture and UV quality still below reference.'),
 ('tram','macro-tram-neutral.png','needs-rework','R4 exact original tram geometry preserved, no new Astra model; darker wet contact shader below line, physical doors/panel deformation unfinished.'),
 ('clock-bronze','macro-clock-neutral.png','needs-rework','R4 bronze/clock geometry retained; WTR contact interpretation improved, cast surface/material still below reference.'),
 ('clock-enamel-glass','macro-clock-side.png','needs-rework','Original broken dial/actual glass remains; no new detailed glass fracture/refraction master.'),
 ('kiosk','macro-kiosk-neutral.png','needs-rework','Original booth and actual lamp untouched geometrically; warm reflection coupled by real lamp source. Booth wood/frame richness still below reference.'),
 ('rail','macro-rail-neutral.png','needs-rework','New physically closed shared-arclength gauge rails, partly submerged crown, actual grounded sleepers/pads; fine corrosion geometry and full wet contact physics still incomplete.'),
 ('water','near-water-on.png','needs-rework','Actual below-plane receiver color/depth, Fresnel, real planar reflection and irregular source glints, visible submerged cobble patches; reference natural microtexture and local contact scattering remain richer.'),
 ('city','macro-city-neutral.png','needs-rework','Exact R4 downstream RNG/geometry preserved; distant authored family and silhouettes still simpler than reference.'),
 ('roof','macro-roof-neutral.png','needs-rework','Exact R4 truss geometry preserved; fine glass and metal texture still below reference.')]
gate={'schema':2,'scope':'hero-art-pilot','scene_id':'A02-REF-ARCH-R5','frozen_contract':True,'artifact':ev('Drowned-City-Surface-Forge-compact.html'),'native_proof':ev('proof-reference.json'),'technical':{'actual_native_frames':True,'zero_unexpected_errors':not a['errors'] and not any(v['errors']for v in run.values()),'offline_verified':not a['external'] and not any(v['external']for v in run.values()),'portrait':run['portrait']['state']['ready'],'landscape':run['compact']['state']['ready']},'shots':[{'id':'hero','kind':'hero','reference':ev(ref),'candidate':ev('hero-on.png'),'camera_match_observation':m['prior_diagnostic'],'landmarks':m['landmarks'],'frozen_light_tolerances':m['frozen_light_tolerances'],'frozen_capture':{'camera':a['hero'][1],'time':a['hero'][0],'exposure':1.035,'geometry_overlay':ev('geometry-overlay.png')},'semantic_regions':m['semantic_regions'],'source_pairs':pairs}], 'required_material_ids':[x[0]for x in material_rows],'material_review':[{'id':i,'frame':ev(f),'status':st,'observation':ob}for i,f,st,ob in material_rows],'optimization':{'performed':True,'proof':ev('pixel-proof-r5.json'),'no_regression_verified':min(q['ssim']for q in opt['hq_vs_compact'])>=.995 and opt['near_batch_gate']['ssim']>=.999},'owner_decision':{'status':'pending'}}
json.dump(gate,open('owner-art-v2-manifest-private.json','w'),indent=2);res=evaluate(gate,root);json.dump(res,open('art-review-r5-gate-private.json','w'),indent=2)
detail=detail_compare(ref,'hero-on.png',m['water_regions']);detail['r4_actual_same_camera']=detail_compare(ref,'baseline-R4-actual.png',m['water_regions']);json.dump(detail,open('visual-diagnostics-r5.json','w'),indent=2)
s=run['compact']['state'];old=json.load(open('artifact-manifest-r4.json'))['architecture'];keys=['arcades','piers','voussoirs','spandrels','trussBays','glassPanes','glassMissing','cityBuildings','cityWindows','litWindows','cityTrees','vines','leaves','dressedStones','archBandStones','spandrelStones','peeledShells','trussRivets','rainStreaks']
preserved={k:{'R4':old.get(k),'R5':s['architecture'].get(k),'exact':old.get(k)==s['architecture'].get(k)}for k in keys}
def percentile(x):return {'samples':len(x),'p50_ms':float(np.percentile(x[1:] or x,50)),'p95_ms':float(np.percentile(x[1:] or x,95)),'first_compile_ms':x[0]}if x else {}
ws=a['water']['state'];tim={'transmission_cpu_submission':percentile(ws['transmissionSamples']),'reflection_cpu_submission':percentile(ws['reflectionSamples']),'scope':'CPU wall-time around renderer.render in software WebGL, first sample excluded p50/p95, not real device GPU/FPS'}
receipt={'scene_id':m['scene_id'],'status':res.get('status'),'scope':'scoped STD06 geometry and independent STD09 water proof; formal dependency STD08 incomplete, no full child DONE','reference_sha256':sha(ref),'owner_R4_screengrab_sha256':sha(prior),'actual_R4_baseline':a['baseline'],'artifact_sha256':sha('Drowned-City-Surface-Forge-compact.html'),'metrics':{'ref':photo(ref),'owner_R4':photo(prior),'native_R4':photo('baseline-R4-actual.png'),'native_R5':photo('hero-on.png')},'gate':res,'source_reon_exact':{p['source_id']:p['reon_exact']for p in pairs},'waterOpticsPairs':op,'opt':opt,'waterTiming':tim,'waterTarget':ws['depthTarget'],'railGrade':s['architecture']['railGrade'],'bankCobbles':s['bankCobbles'],'debrisGroundContacts':s['debrisGroundContacts'],'R4GeometryCountsPreserved':preserved,'material_review':[{k:v for k,v in row.items()if k!='frame'}|{'frame_sha256':row['frame']['sha256']}for row in gate['material_review']],'limitations':['private owner original and screengrab not published; only source hashes and metric summaries','artistic parity not reached; no owner approval','physical iPhone not tested','STD09 dependency STD08 incomplete, no full completion','transmission/depth only opaque receiver clipped to below water; no full scene refraction/collision physics','static underwater receiver cached by pose/source/material epoch; source lamp flicker timing approximated until next invalidation','no full water clipping negative tests or continuous optical proof across every object']}
json.dump(receipt,open('art-review-r5-receipt.json','w'),indent=2)
print(json.dumps({'status':res.get('status'),'flags':res.get('diagnostic_flags'),'sourceReon':receipt['source_reon_exact'],'waterOpticsPairs':op,'opt':opt,'timings':tim,'geometryPreserved':all(v['exact']for v in preserved.values())},indent=2))
