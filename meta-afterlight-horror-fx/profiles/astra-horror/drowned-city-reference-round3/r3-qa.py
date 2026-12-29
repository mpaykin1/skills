from pathlib import Path
import sys,json,hashlib
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'owner-art-review-v2'))
from art_acceptance import evaluate,photo,sha,semantic_masks,compare_light,source_differential
R=Path('.');REF=Path('../drowned-city-reference-round3/private/IMG_7683.jpeg');R2=Path('../drowned-city-reference-round3/private/IMG_7682.jpeg')
def ev(p):return {'path':str(p),'sha256':sha(p)}
def metric(a,b):
 a=np.asarray(Image.open(a).convert('RGB'),np.float64);b=np.asarray(Image.open(b).convert('RGB'),np.float64)
 if a.shape!=b.shape:raise ValueError('dimensions')
 x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y
 ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))
 return {'ssim':float(ss.mean()),'mae':float(np.mean(np.abs(a-b))),'changedPixels':int(np.any(a!=b,axis=2).sum()),'pixels':int(a.shape[0]*a.shape[1])}
opt={'hq_vs_compact':[metric('hq-ref-%d.png'%i,'compact-ref-%d.png'%i) for i in range(3)],'near_batch_gate':metric('batch-default.png','batch-near-unbatched.png')}
json.dump(opt,open('pixel-proof-r3.json','w'),indent=2)
m=json.load(open('frozen-art-contract-r3.json'));art=json.load(open('art-native-proof-r3.json'));runtime=json.load(open('proof-reference.json'));batch=json.load(open('batch-touch-proof.json'))
frozen={'camera':art['overlay']['camera'],'time':art['overlay']['time'],'exposure':art['overlay']['exposure'],'geometry_overlay':ev('geometry-overlay.png')}
assert art['overlay']['camera']==m['camera']['landscape']['position'] and art['overlay']['angles']==m['camera']['landscape']['angles'] and art['overlay']['time']==m['camera']['landscape']['time'] and art['overlay']['exposure']==m['exposure']
pairs=[];forbidden=[]
for p in m['source_pairs']:
 n=p['source_id'];off='hero-'+n+'-off.png';reon='hero-'+n+'-reon.png';f=art['frames'];recover=(f['hero-on']==f[reon.removesuffix('.png')]);pairs.append({**p,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev(off),'reon_exact':recover})
 if not recover:forbidden.append(n)
materials=[
 ('stone','macro-stone.png','needs-rework','Real stone blocks, irregular surface and troughs; macro still has too regular faces and simplistic erosion versus reference.'),
 ('tram','macro-tram.png','needs-rework','Original mesh, dark empty/broken glass, aged metal rails and panels; door and bent metal more sculptural in reference.'),
 ('clock-bronze','macro-clock.png','needs-rework','Actual cast bronze rings, lugs, recessed cracked glass and original dial aperture. Reference ornate bronze sculptural details and contact rubble remain more complex.'),
 ('clock-enamel-glass','macro-clock-side.png','needs-rework','True physically cut dial and attached translucent glass fragments; more historical typography, corrosion and fractured reflectance needed.'),
 ('kiosk','macro-kiosk.png','needs-rework','Real thin frame sections, wood, roof, localized internal lamp; compare interior warm region and preserve old timber depth.'),
 ('rail','macro-rail.png','needs-rework','Closed continuous worn profile, aged crown, physical fishplates/bolts; needs irregular partly submerged floor contact and selective narrow highlights.'),
 ('water','macro-water.png','needs-rework','True planar reflection + stochastic rain fronts, darker calmer water; foreground mirror still too smooth/synthetic vs original irregular waves.'),
 ('city','macro-city.png','needs-rework','Individual roof types, shutters/balconies and real arched waterfront palace; distant architectural silhouette/detail still below reference.'),
 ('roof','hero-on.png','needs-rework','True heavy structural curved trusses, extra diagonal lattice and broken glazing visible in hero; no matched reference macro.'),
]
gate={'schema':2,'scope':'hero-art-pilot','scene_id':m['scene_id'],'frozen_contract':True,'artifact':ev('Drowned-City-Surface-Forge-compact.html'),'native_proof':ev('proof-reference.json'),'technical':{'actual_native_frames':True,'zero_unexpected_errors':not art['errors'] and not any(v['errors'] for v in runtime.values()),'offline_verified':not art['external'] and not any(v['external'] for v in runtime.values()),'portrait':runtime['portrait']['state']['ready'],'landscape':runtime['compact']['state']['ready']},'shots':[{'id':'hero','kind':'hero','reference':ev(REF),'candidate':ev('hero-on.png'),'camera_match_observation':m['prior_diagnostic'],'landmarks':m['landmarks'],'frozen_light_tolerances':m['frozen_light_tolerances'],'frozen_capture':frozen,'semantic_regions':m['semantic_regions'],'source_pairs':pairs}], 'required_material_ids':[x[0]for x in materials],'material_review':[{'id':i,'frame':ev(f),'status':st,'observation':ob}for i,f,st,ob in materials],'optimization':{'performed':True,'proof':ev('pixel-proof-r3.json'),'no_regression_verified': min(q['ssim'] for q in opt['hq_vs_compact'])>=.995 and opt['near_batch_gate']['ssim']>=.999},'owner_decision':{'status':'pending'}}
res=evaluate(gate,R);json.dump(res,open('art-review-r3-gate-private.json','w'),indent=2)
# Public receipt deliberately excludes local paths/IDs and images of private originals.
receipt={'scene_id':m['scene_id'],'status':res.get('status'),'scope':'hero-art pilot, no owner acceptance; only hero independent reference, native near/macro actual','reference_sha256':sha(REF),'owner_rejected_r2_sha256':sha(R2),'artifact_sha256':sha('Drowned-City-Surface-Forge-compact.html'),'frozen_capture':{**frozen,'geometry_overlay':{'sha256':frozen['geometry_overlay']['sha256']}},'metrics':{'ref':photo(REF),'owner_r2':photo(R2),'r3':photo('hero-on.png')},'gate':res,'source_reon_exact':{p['source_id']:p['reon_exact'] for p in pairs},'opt':opt,'material_review':[{k:v for k,v in row.items() if k!='frame'}|{'frame_sha256':row['frame']['sha256']}for row in gate['material_review']],'macro_record':art['materials'],'limitations':['reference original image not published; exact reference bytes local owner-authorized','semantic region/landmarks are manually annotated diagnostics','scope hero-only independent reference, native near/macro evidence not independent owner macro','artistic parity not reached','physical iPhone not tested']}
json.dump(receipt,open('art-review-r3-receipt.json','w'),indent=2)
print(json.dumps({'status':res.get('status'),'flags':res.get('diagnostic_flags'),'source_reon_exact':receipt['source_reon_exact'],'opt':opt,'source_differences':res.get('shots',[{}])[0].get('source_differentials')},indent=2))
