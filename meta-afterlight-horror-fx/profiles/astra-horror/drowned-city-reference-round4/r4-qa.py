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
json.dump(opt,open('pixel-proof-r4.json','w'),indent=2)
m=json.load(open('frozen-art-contract-r4.json'));art=json.load(open('art-native-proof-r3.json'));runtime=json.load(open('proof-reference.json'));batch=json.load(open('batch-touch-proof.json'))
frozen={'camera':art['overlay']['camera'],'time':art['overlay']['time'],'exposure':art['overlay']['exposure'],'geometry_overlay':ev('geometry-overlay.png')}
assert art['overlay']['camera']==m['camera']['landscape']['position'] and art['overlay']['angles']==m['camera']['landscape']['angles'] and art['overlay']['time']==m['camera']['landscape']['time'] and art['overlay']['exposure']==m['exposure']
pairs=[];forbidden=[]
for p in m['source_pairs']:
 n=p['source_id'];off='hero-'+n+'-off.png';reon='hero-'+n+'-reon.png';f=art['frames'];recover=(f['hero-on']==f[reon.removesuffix('.png')]);pairs.append({**p,'fixed_camera_time_exposure':True,'on':ev('hero-on.png'),'off':ev(off),'reon_exact':recover})
 if not recover:forbidden.append(n)
materials=[
 ('stone','macro-stone-neutral.png','needs-rework','R4 full four-face closed irregular ashlar courses and layered plaster chips with no circular black decal spots; geometry much stronger but macro stone scale and material richness remain below photographic reference.'),
 ('tram','macro-tram.png','needs-rework','Original mesh, dark empty/broken glass, aged metal rails and panels; door and bent metal more sculptural in reference.'),
 ('clock-bronze','macro-clock.png','needs-rework','Actual cast bronze rings, lugs, recessed cracked glass and original dial aperture. Reference ornate bronze sculptural details and contact rubble remain more complex.'),
 ('clock-enamel-glass','macro-clock-side.png','needs-rework','True physically cut dial and attached translucent glass fragments; more historical typography, corrosion and fractured reflectance needed.'),
 ('kiosk','macro-kiosk.png','needs-rework','Real thin frame sections, wood, roof, localized internal lamp; compare interior warm region and preserve old timber depth.'),
 ('rail','macro-rail.png','needs-rework','Closed continuous worn profile, aged crown, physical fishplates/bolts; needs irregular partly submerged floor contact and selective narrow highlights.'),
 ('water','macro-water.png','needs-rework','True planar reflection + stochastic rain fronts, darker calmer water; foreground mirror still too smooth/synthetic vs original irregular waves.'),
 ('city','macro-city.png','needs-rework','Individual roof types, shutters/balconies and real arched waterfront palace; distant architectural silhouette/detail still below reference.'),
 ('roof','macro-roof-neutral.png','needs-rework','R4 true heavy truss web, crossed diagonal lattice and triangulated bolted gussets, actual incomplete glazing; geometry strengthened, fine corrosion and glass fracture still below reference.'),
]
gate={'schema':2,'scope':'hero-art-pilot','scene_id':m['scene_id'],'frozen_contract':True,'artifact':ev('Drowned-City-Surface-Forge-compact.html'),'native_proof':ev('proof-reference.json'),'technical':{'actual_native_frames':True,'zero_unexpected_errors':not art['errors'] and not any(v['errors'] for v in runtime.values()),'offline_verified':not art['external'] and not any(v['external'] for v in runtime.values()),'portrait':runtime['portrait']['state']['ready'],'landscape':runtime['compact']['state']['ready']},'shots':[{'id':'hero','kind':'hero','reference':ev(REF),'candidate':ev('hero-on.png'),'camera_match_observation':m['prior_diagnostic'],'landmarks':m['landmarks'],'frozen_light_tolerances':m['frozen_light_tolerances'],'frozen_capture':frozen,'semantic_regions':m['semantic_regions'],'source_pairs':pairs}], 'required_material_ids':[x[0]for x in materials],'material_review':[{'id':i,'frame':ev(f),'status':st,'observation':ob}for i,f,st,ob in materials],'optimization':{'performed':True,'proof':ev('pixel-proof-r4.json'),'no_regression_verified': min(q['ssim'] for q in opt['hq_vs_compact'])>=.995 and opt['near_batch_gate']['ssim']>=.999},'owner_decision':{'status':'pending'}}
json.dump(gate,open('owner-art-v2-manifest-private.json','w'),indent=2);res=evaluate(gate,R);json.dump(res,open('art-review-r4-gate-private.json','w'),indent=2)
# Public receipt deliberately excludes local paths/IDs and images of private originals.
receipt={'scene_id':m['scene_id'],'status':res.get('status'),'scope':'hero-art pilot, no owner acceptance; only hero independent reference, native near/macro actual','reference_sha256':sha(REF),'owner_rejected_r2_sha256':sha(R2),'artifact_sha256':sha('Drowned-City-Surface-Forge-compact.html'),'frozen_capture':{**frozen,'geometry_overlay':{'sha256':frozen['geometry_overlay']['sha256']}},'metrics':{'ref':photo(REF),'owner_r2':photo(R2),'r3':photo('../drowned-city-reference-round3-lightfix/hero-on.png'),'r4':photo('hero-on.png')},'gate':res,'source_reon_exact':{p['source_id']:p['reon_exact'] for p in pairs},'opt':opt,'material_review':[{k:v for k,v in row.items() if k!='frame'}|{'frame_sha256':row['frame']['sha256']}for row in gate['material_review']],'macro_record':art['materials'],'geometry_views':art.get('geometry',[]),'walkthrough':art.get('walkthrough',[]),'actual_masonry_audit':runtime['compact']['state'].get('closedMasonryAudit'),'clock_pier_contact':runtime['compact']['state'].get('clockPierContact'),'clock_rubble_contact':runtime['compact']['state'].get('clockRubbleContact'),'limitations':['reference original image not published; exact reference bytes local owner-authorized','semantic region/landmarks are manually annotated diagnostics','scope hero-only independent reference, native near/macro evidence not independent owner macro','artistic parity not reached','physical iPhone not tested']}
json.dump(receipt,open('art-review-r4-receipt.json','w'),indent=2)
print(json.dumps({'status':res.get('status'),'flags':res.get('diagnostic_flags'),'source_reon_exact':receipt['source_reon_exact'],'opt':opt,'source_differences':res.get('shots',[{}])[0].get('source_differentials')},indent=2))
