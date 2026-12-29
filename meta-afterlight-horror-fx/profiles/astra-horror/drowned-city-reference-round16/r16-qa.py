from pathlib import Path
import sys,json,hashlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0,'qa')
from art_acceptance import evaluate,photo,sha,semantic_masks,source_differential,compare_light
from visual_diagnostics import compare as detail_compare
root=Path('.');ref=Path('private/IMG_7683(2).jpeg');prior=Path('baseline-R15-actual.png')
def ev(p):return {'path':str(p),'sha256':sha(p)}
def metric(a,b):
 a=np.asarray(Image.open(a).convert('RGB'),np.float64);b=np.asarray(Image.open(b).convert('RGB'),np.float64);assert a.shape==b.shape
 x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y
 ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225));return {'ssim':float(ss.mean()),'mae':float(np.mean(np.abs(a-b))),'changedPixels':int(np.any(a!=b,axis=2).sum()),'pixels':int(a.shape[0]*a.shape[1])}
m=json.load(open('frozen-art-contract-r16.json'));a=json.load(open('water-native-proof-r16.json'));run=json.load(open('orbit-native-r16.json'))
names=['hero','phase-0','phase-2.3','near','close-water']+[f'{r}-side-{i}'for r in ('tram','kiosk','clock','city')for i in range(6)]+[r+'-macro'for r in ('tram','kiosk','clock','city')];opt={'hq_vs_compact':{n:metric('hq-'+n+'.png','compact-'+n+'.png')for n in names},'compact_vs_unbatched':{n:metric('unbatched-'+n+'.png','compact-'+n+'.png')for n in names},'near_batch_gate':metric('unbatched-near.png','compact-near.png')}
json.dump(opt,open('pixel-proof-r16.json','w'),indent=2)
pairs=[]
for p in m['source_pairs']:
 n=p['source_id'];pairs.append({**p,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev('hero-'+n+'-off.png'),'reon_exact':a['pairs'][n]['restored']})
lp=json.load(open('local-source-contract.json'))['warm'];localPair={**lp,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev('hero-local-warm-off.png'),'reon_exact':a['localContrast']['hero']['reonExact']};pairs.append(localPair)
localDiff=source_differential('.',localPair)
op=[]
for p in m['optics_pairs']:
 n=p['source_id'];d=source_differential('.', {**p,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev('hero-'+n+'-off.png')});op.append({**d,'reon_exact':a['optics'][n]['restored']})
# Actual candidate semantic ID bounding boxes substitute measured candidate geometry positions; reference and tolerances frozen.
ids0=np.array(Image.open('semantic-id.png').convert('RGB'));H,W=ids0.shape[:2]
for lm in m['landmarks']:
 if lm['kind']!='bbox' or lm['id'] not in ('tram','kiosk','clock'):continue
 ch={'tram':0,'kiosk':1,'clock':2}[lm['id']];mask=(ids0[:,:,ch]>180)&(np.max(np.delete(ids0,ch,axis=2),axis=2)<50);yy,xx=np.where(mask)
 if len(xx):lm['candidate']=[float(xx.min()/W),float(yy.min()/H),float((xx.max()+1)/W),float((yy.max()+1)/H)]
bounce=None
if a.get('bounce'):
 bp=m['wet_bounce_pair'];bounce=source_differential('.', {**bp,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev('hero-wet-bounce-off.png')});bounce['reon_exact']=a['bounce']['restored'];bounce['geometry']=a['bounce']['geometry']
material_rows=[
 ('stone','macro-stone-neutral.png','needs-rework','Exact #395 177 physically recessed closed source meshes, 103 stone spalls,26 supported shell tears,48 arch pockets; inherited full768, untouched UV/rest and incomplete overall material art.'),
 ('tram','macro-tram-neutral.png','needs-rework','Exact #370 source-derived tram with 13 donor meshes, closed deformed panels, real portals/glass/interior, rooted leaves and source-metric weather. Original source enamel/rust finish materially improved under #405, but reference level still unapproved.'),
 ('clock-bronze','macro-clock-neutral.png','needs-rework','Exact #371 original cast bronze housing, distinct eight PBR channels and real ornament; actual in-city contact seated, art still below reference.'),
 ('clock-enamel-glass','macro-clock-side.png','needs-rework','Exact #371 source cast station clock seated on actual terrain; no new detailed glass fracture/refraction master.'),
 ('kiosk','macro-kiosk-neutral.png','needs-rework','Exact #367 detailed kiosk with actual ribs, thin frame glazing, real interior and donor lamp. Warm reflection physically coupled. Reference level unapproved.'),
 ('rail','macro-rail-neutral.png','needs-rework','R8 retained full768 source rail-web/crown/fastener/wood roles on exact closed original mesh; native near macro, wet/micro A/B; physical corrosion geometry and full hydrodynamics incomplete.'),
 ('water','near-water-on.png','needs-rework','Exact #376 actual source aperiodic gravity/capillary packets, actual depth-constrained Snell screen refraction, bounded normal/real reflection and near/close debug. Artistic reference richness and full fluid contact remain open.'),
 ('city','macro-city-neutral.png','needs-rework','Exact #372 city with #384 physical recessed rooms and 5 local lamp families, preserved PRNG; city art density remains below reference.'),
 ('roof','macro-roof-neutral.png','needs-rework','R8 retained original truss geometry exact, full768 source iron and glass maps distinct alpha/normal/roughness; native rotating light macro, exact glass transport and reference richness open.')]
gate={'schema':2,'scope':'hero-art-pilot','scene_id':'A02-REF-ARCH-R16','frozen_contract':True,'artifact':ev('Drowned-City-Surface-Forge-compact.html'),'native_proof':ev('orbit-native-r16.json'),'technical':{'actual_native_frames':True,'zero_unexpected_errors':not a['errors'] and not any(v['errors']for v in run.values()),'offline_verified':not a['external'] and not any(v['external']for v in run.values()),'portrait':run['portrait']['state']['ready'],'landscape':run['compact']['state']['ready']},'shots':[{'id':'hero','kind':'hero','reference':ev(ref),'candidate':ev('hero-on.png'),'camera_match_observation':m['prior_diagnostic'],'landmarks':m['landmarks'],'frozen_light_tolerances':m['frozen_light_tolerances'],'frozen_capture':{'camera':a['hero'][1],'time':a['hero'][0],'exposure':1.035,'geometry_overlay':ev('geometry-overlay.png')},'semantic_regions':m['semantic_regions'],'source_pairs':pairs}], 'required_material_ids':[x[0]for x in material_rows],'material_review':[{'id':i,'frame':ev(f),'status':st,'observation':ob}for i,f,st,ob in material_rows],'optimization':{'performed':True,'proof':ev('pixel-proof-r16.json'),'no_regression_verified':min(q['ssim']for q in opt['hq_vs_compact'].values())>=.995 and min(q['ssim']for q in opt['compact_vs_unbatched'].values())>=.999 and opt['near_batch_gate']['ssim']>=.999},'owner_decision':{'status':'pending'}}
json.dump(gate,open('owner-art-v2-manifest-private.json','w'),indent=2);res=evaluate(gate,root);json.dump(res,open('art-review-r16-gate-private.json','w'),indent=2)
detail=detail_compare(ref,'hero-on.png',m['water_regions']);detail['r11_actual_same_camera']=detail_compare(ref,'baseline-R11-actual.png',m['water_regions']);json.dump(detail,open('visual-diagnostics-r16.json','w'),indent=2)
s=run['compact']['state'];old=json.load(open('r11-protected-architecture.json'));keys=list(old)
preserved={k:{'R11':old.get(k),'R16':s['architecture'].get(k),'exact':old.get(k)==s['architecture'].get(k)}for k in keys}
def percentile(x):return {'samples':len(x),'p50_ms':float(np.percentile(x[1:] or x,50)),'p95_ms':float(np.percentile(x[1:] or x,95)),'first_compile_ms':x[0]}if x else {}
ws=a['water']['state'];tim={'transmission_cpu_submission':percentile(ws['transmissionSamples']),'reflection_cpu_submission':percentile(ws['reflectionSamples']),'scope':'CPU wall-time around renderer.render in software WebGL, first sample excluded p50/p95, not real device GPU/FPS'}

# Actual color IDs, never artwork similarity.
ids=np.array(Image.open('semantic-id.png').convert('RGB'));maskMetrics={}
for ch,name in enumerate(('tram','kiosk','clock')):
 mask=(ids[:,:,ch]>180)&(np.max(np.delete(ids,ch,axis=2),axis=2)<50);yy,xx=np.where(mask);maskMetrics[name]={'pixels':int(mask.sum()),'bbox':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]if len(xx) else None}
city=(ids[:,:,0]>180)&(ids[:,:,1]>180)&(ids[:,:,2]<50);yy,xx=np.where(city);maskMetrics['city']={'pixels':int(city.sum()),'bbox':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]if len(xx) else None}
priorSemantic=semantic_masks(ref,prior,m['semantic_regions']);currentSemantic=semantic_masks(ref,'hero-on.png',m['semantic_regions']);
receipt={'R15toR16SemanticRegression':{'prior':priorSemantic[0],'priorFlags':priorSemantic[1],'current':currentSemantic[0],'currentFlags':currentSemantic[1],'newFlags':sorted(set(currentSemantic[1])-set(priorSemantic[1])),'clearedFlags':sorted(set(priorSemantic[1])-set(currentSemantic[1])),'thresholdsAndMasksUnchanged':True,'action':'NEEDS_REWORK; tram exterior finish scoped improvement, cold HOLD; no global compensation'},'localContrast':a['localContrast'],'localWarmDifferential':localDiff,'cityWindow':a['cityWindow'],'weatherFog':a['weather'],'receiverPolicy':a['receiverPolicy'],'freshReceiver':a['receiver'],'nearOpticsPairs':a['nearPairs'],'wetBounce':bounce,'legacyMaps':a['legacyMaps'],'legacyAttrAudit':a['legacyAttrs'],'solidSemanticMasks':maskMetrics,'assetContact':a['contact'],'mapHashes':a['materialHashes'],'scene_id':m['scene_id'],'status':res.get('status'),'scope':'R16 exact #405 tram enamel source on immutable R15; exact #391 warm receiver recomputed from new clock occlusion; physical room source/roof rain/height-depth fog/water/L12 retained, actual local warm controls; cold HOLD and art dependencies incomplete','reference_sha256':sha(ref),'actual_R15_screengrab_sha256':sha(prior),'actual_R11_baseline':a['baseline'],'artifact_sha256':sha('Drowned-City-Surface-Forge-compact.html'),'metrics':{'ref':photo(ref),'native_R15_prior':photo(prior),'native_R11':photo('baseline-R11-actual.png'),'native_R16':photo('hero-on.png')},'gate':res,'source_reon_exact':{p['source_id']:p['reon_exact']for p in pairs},'waterOpticsPairs':op,'opt':opt,'waterTiming':tim,'waterTarget':ws['depthTarget'],'railGrade':s['architecture']['railGrade'],'bankCobbles':s['bankCobbles'],'debrisGroundContacts':s['debrisGroundContacts'],'R11ArchitectureProtected':preserved,'material_review':[{k:v for k,v in row.items()if k!='frame'}|{'frame_sha256':row['frame']['sha256']}for row in gate['material_review']],'limitations':['private owner original and screengrab not published; only source hashes and metric summaries','artistic parity not reached; no owner approval','physical iPhone not tested','STD09 dependency STD08 incomplete, no full completion','transmission/depth only opaque receiver clipped to below water; no full scene refraction/collision physics','static underwater receiver cached by pose/source/material epoch; source lamp flicker timing approximated until next invalidation','No full water clipping negative tests or continuous optical proof across every object','Above-water source fog only; no direct water-front leg or split reflected path; no double attenuation. No full dynamic rain geometry cache or complete fluid/wetness simulation']}
json.dump(receipt,open('art-review-r16-receipt.json','w'),indent=2)
print(json.dumps({'status':res.get('status'),'flags':res.get('diagnostic_flags'),'sourceReon':receipt['source_reon_exact'],'waterOpticsPairs':op,'opt':opt,'timings':tim,'geometryPreserved':all(v['exact']for v in preserved.values())},indent=2))
