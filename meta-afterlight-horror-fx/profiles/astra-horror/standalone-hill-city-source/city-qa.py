import json,sys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0,'qa')
from art_acceptance import source_differential,sha,photo
from visual_diagnostics import compare
def ev(p):return {'path':str(p),'sha256':sha(p)}
def metric(a,b):
 a=np.asarray(Image.open(a).convert('RGB'),np.float64);b=np.asarray(Image.open(b).convert('RGB'),np.float64);assert a.shape==b.shape
 x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y;ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))
 return {'ssim':float(ss.mean()),'mae':float(np.mean(abs(a-b))),'changedPixels':int(np.any(a!=b,axis=2).sum()),'pixels':int(a.shape[0]*a.shape[1])}
base='../drowned-city-reference-round5';ref=Path(base+'/private/IMG_7683(2).jpeg');candidate='compact-hero-on.png';prior=base+'/hero-on.png'
f=json.load(open('frozen-r5-preserved-contract.json'));native=json.load(open('city-native-proof.json'));orient=json.load(open('proof-reference.json'));source=json.load(open('city-source-proof.json'));standalone=json.load(open('city-standalone-proof.json'))
pairs=[]
for p in f['source_pairs']+f['optics_pairs']:
 n=p['source_id'];q=source_differential('.',dict(p,fixed_camera_time_exposure=True,on=ev(candidate),off=ev('compact-'+n+'-off.png')));q['reon_exact']=sha(candidate)==sha('compact-'+n+'-reon.png');pairs.append(q)
optim={'hq_compact':[metric('hq-'+p+'.png','compact-'+p+'.png')for p in ['hero-on','hero-2.25','hero-4.05','near']],'city_batch':metric('unbatched-hero-on.png','compact-hero-on.png')}
r5=json.load(open(base+'/proof-reference.json'))['compact']['state'];new=orient['compact']['state'];exclude={'cityBuildings','cityWindows','litWindows','cityTrees','hillCity','cityRngPreservation'};pres={k:{'exact':r5['architecture'].get(k)==new['architecture'].get(k)}for k in r5['architecture'] if k not in exclude}
state_keys=['surfaceDigest','plateStats','clockPierContact','clockRubbleContact','propDetails','debrisGroundContacts','bankCobbles','route','closedMasonryAudit'];protected={k:r5.get(k)==new.get(k)for k in state_keys}
masks={'hill_core':[.47,.19,.91,.49],'lower_waterfront':[.43,.39,.72,.61]}
try:
 diagnostics=compare(ref,candidate,masks);diagnostics['r5_same_frozen_pose']=compare(ref,prior,masks)
except Exception as e:diagnostics={'reason':str(e),'candidate':photo(candidate),'ref':photo(ref),'r5':photo(prior)}
source_summ=[{'seed':q['seed'],'digest':q['geometrySHA256'],'repeat':q.get('repeatSHA256'),'triangles':q['tri'],'meshes':q['meshCount'],'openings':q['audit']['actualOpenings'],'windows':q['stats']['cityWindows'],'litWindows':q['stats']['litWindows'],'cavity':{k:v for k,v in q['cavity'].items()if k!='failures'},'support':{k:v for k,v in q['audit']['support'].items()if k!='records'},'overlapPairs':q['audit']['overlapPairs'],'minimumGap':q['audit']['minimumGap'],'invalid':q['invalid'],'roofFamilies':q['audit']['roofFamilies']}for q in source]
result={'scope':'A02 STD02 standalone city source and isolated test integration only; full STD02/GEO03 and other dependencies remain OPEN','status':'NEEDS_REWORK','artifact':{'compact':ev('Drowned-City-Surface-Forge-compact.html'),'hq':ev('Drowned-City-Surface-Forge-hq.html'),'source_atlas':ev('A02-Hill-City-Source-Atlas.html')},'baseline':{'pr':369,'commit':'4382e2468565e5b6d9e8e5ec37943aba7a44acda','artifact_sha256':sha('baseline/A02-R5-compact.html'),'actual_frozen_hero_sha256':sha(prior),'scope':'exact prior R5 actual frame at same frozen pose, not newly replayed in this pass'},'reference_sha256':sha(ref),'metrics':{'reference':photo(ref),'R5':photo(prior),'R6':photo(candidate)},'source_pairs':pairs,'atlas':optim,'geometry_preserved':pres,'protected_state':protected,'source_generator':source_summ,'native':{k:{'readyMs':v['readyMs'],'errors':v['errors'],'external':v['external'],'heroStats':v['heroStats'],'macros':v['macros'],'frames':v['frames']}for k,v in native.items()},'orientation':{k:{'readyMs':v['readyMs'],'errors':v['errors'],'external':v['external'],'route':v['state']['route'],'taps':v['taps'],'frames':v['frames']}for k,v in orient.items()},'standalone_native':[{k:v for k,v in r.items()if k!='state'}|{'owners':r['state']['ownerCount'],'parts':r['state']['rawParts']}for r in standalone],'diagnostics':diagnostics,'full_v2':'BLOCKED_EVIDENCE: exact current artifact lacks separate every-material macro/rotating-light inventory and complete artistic review; scoped seven mask A/B checks only are evaluated. No previous artifact reviews carried forward.', 'limits':['Physical iPhone not tested; software browser CPU timing only','All user screenshots withheld, all 85 criteria still open','No complete city walkability or every tree/prop collision proof; sampled game route and scoped foundation/footprint checks only','Procedural material continuity improved in all facade boxes; geometry remains simpler than etalon, window interiors not furnished, all city materials still needs-rework','Prior R5 noncity geometry preserved by exact dependency files, fixed shared PRNG and actual state comparisons; not full image parity because reflected city intentionally changes.']}
json.dump(result,open('city-final-receipt.json','w'),indent=2)
print(json.dumps({'status':result['status'],'atlas':optim,'pairs':pairs,'noncity_exact':all(a['exact']for a in pres.values()),'protected_state':protected,'nativeErrors':[(k,v['errors'],v['external'])for k,v in native.items()],'standalone_errors':[(r['seed'],r['errors'],r['external'])for r in standalone]},indent=2))
