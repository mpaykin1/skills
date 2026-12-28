from pathlib import Path
import json,hashlib,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
J=lambda f:json.load(open(f));sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
base=J('baseline-r15-artifact-manifest-r15.json');oldOrbit=J('baseline-r15-orbit-native-r15.json');r=J('orbit-native-r16.json');raw=J('artifact-manifest-tram-art-r16.json');source=J('tram-art-native-proof-on.json')[0];prevCable={q['spec']['id']:q for q in J('baseline-r15-cable-native-proof-all.json')};prevClock=J('baseline-r15-clock-preservation-r15-receipt.json');prevMasonry=J('baseline-r15-masonry-integration-r15-receipt.json');prevCableReceipt=J('baseline-r15-cable-integration-r15-receipt.json');direct=J('direct-source-preservation-r16.json')
a=r['compact']['mechanical'];old=prevCable['on']['state'];native=all(not q['errors']and not q['external']for q in r.values())
art=J('art-review-r16-receipt.json');m=J('pixel-proof-r16.json');warm=J('local-contrast-r16-receipt.json');window=J('window-qa.json');weather=J('weather-fog-diagnostics-r16.json')
exactOff=raw['sourceOffExactR15LandscapePortrait'] and raw['sourceOnExactRestore'] and raw['geometrySemanticAndDepthExactR15'] and source['sha']==sha('Drowned-City-Surface-Forge-compact.html') and source['frames']['tram-art-off']==sha('../drowned-city-reference-round15/compact-hero.png') and raw['zeroNativeJSErrorAndExternalHTTP']
def metric(f,g):
 x,y=[np.asarray(Image.open(n).convert('RGB'),float)for n in (f,g)];assert x.shape==y.shape
 d=np.abs(x-y);mx=gaussian_filter(x,(1.5,1.5,0));my=gaussian_filter(y,(1.5,1.5,0));vx=gaussian_filter(x*x,(1.5,1.5,0))-mx*mx;vy=gaussian_filter(y*y,(1.5,1.5,0))-my*my;c=gaussian_filter(x*y,(1.5,1.5,0))-mx*my;s=((2*mx*my+6.5025)*(2*c+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225))
 return {'ssim':float(s.mean()),'changedPixels':int(np.any(x!=y,axis=2).sum()),'changed3':int((d.max(2)>=3).sum())}
def solid(p):
 s=np.asarray(Image.open(p).convert('RGB'));return {'clock':(s[:,:,2]>180)&(s[:,:,0]<50)&(s[:,:,1]<50),'kiosk':(s[:,:,1]>180)&(s[:,:,0]<50)&(s[:,:,2]<50)}
s0,s1=solid('semantic-id.png'),solid('../drowned-city-reference-round15/semantic-id.png')
clock={}
clock['preservedSourceIdentity']=a['clock']['sourceIdentity']==a['clock']['afterIdentity']==old['clockComposition']['sourceIdentity'] and a['clock']['sourceIdentity']['meshes']==292 and a['clock']['supportIdentity']==a['clock']['supportAfter']==old['clockComposition']['supportIdentity']
clock['nativeExactOffOn']=bool(exactOff) and prevClock['gates']['nativeExactOffOn']
clock['selectedActualCollision']=all(q['mechanical']['clock']['finalMasonryCheck']==old['clockComposition']['finalMasonryCheck'] and q['mechanical']['clock']['finalMasonryCheck']['selected']['valid']and not q['mechanical']['clock']['finalMasonryCheck']['selected']['collision']['overlaps']and len(q['mechanical']['clock']['finalMasonryCheck']['old']['collision']['overlaps'])>=12 for q in r.values())
clock['sourceMapsExact']=all(q['mechanical']['material']==old['clockMaterials']for q in r.values())
clock['sourceLightTargetOnly']=all(q['mechanical']['light']==old['clockLight']for q in r.values())
clock['protectedSource']=all(q['state']['architecture']==oldOrbit[n]['state']['architecture']and q['state']['surfaceDigest']==oldOrbit[n]['state']['surfaceDigest']and q['state']['clockTerrainContact']==oldOrbit[n]['state']['clockTerrainContact']and q['state']['clockPierContact']==oldOrbit[n]['state']['clockPierContact']and q['state']['clockRubbleContact']==oldOrbit[n]['state']['clockRubbleContact']for n,q in r.items())
clock['actualRouteSafe']=all(q['state']['route']==oldOrbit[n]['state']['route']and q['state']['route']['collisionHits']==0 for n,q in r.items())and all(all(not st['contact']for st in x['steps'])and x['displacement']>.05 for x in J('key-route-r16-proof.json')['runs'])
clock['compositionImproved']=all(np.array_equal(s0[k],s1[k])for k in s0)and prevClock['gates']['compositionImproved']
clock['noNewFixedSemanticFlags']=not art['R15toR16SemanticRegression']['newFlags']
clock['inheritedMasks']=all(art['source_reon_exact'].values())and all(not d['flags']for d in art['waterOpticsPairs'])and not art['wetBounce']['flags']
clock['warmPhysicalSource']=warm['status']=='SCOPED_WARM_POSITIVE'
clock['windowLocal']=all(z['outsidePixels']==0 for z in window['nativeLocalMasks'].values())and window['nativeHQCompact']['passed']
clock['weatherAndFog']=weather['fog']['technicalDensityPass']and weather['rain']['technicalContactPass']
clock['wetBouncePhysical']=all(q['state']['wetBounce']==oldOrbit[n]['state']['wetBounce']for n,q in r.items())
clock['matchedOpt']=min(v['ssim']for n,v in m['hq_vs_compact'].items()if n.startswith('clock')or n=='hero')>=.995 and min(v['ssim']for n,v in m['compact_vs_unbatched'].items()if n.startswith('clock')or n=='hero')>=.999
clock['sixSidesAndReturn']=all(q['roots']['clock']['returned']and len(set(q['roots']['clock']['hashes']))==6 for q in r.values())and all(r[k]['taps']['clock']['returned']and len(set(r[k]['taps']['clock']['hashes']))==6 for k in ('compact','portrait'))
clock['native']=native
# Actual current cable attachment/source records, direct fixture and new native six sides/taps. Prior independent source OFF preserved via exact R16 art-off R15 + R15 cable-off R14 receipt.
cable={}
cable['sourceExactR15']=all(q['state']['cableSource']==old['cableSource'] and {k:v for k,v in q['mechanical']['cable'].items()if k!='meshCount'}=={k:v for k,v in old['cableSource'].items()if k!='meshCount'} and q['mechanical']['cable']['meshCount']>0 for q in r.values())and direct['cable-source-geometry-audit.json']['exact']and direct['fixture-test.json']['exact']
cable['attachedAndClosed']=a['cable']['accepted']==3 and r['compact']['state']['cableSource']['meshCount']==19 and sum(len(x['mounting'])for x in a['cable']['records']if x['accepted'])==5 and all(not x['unexpected']and not x['unexpectedNew']and not x['openEdges']and all(z['supportHits']>0 and z['detached']==0 for z in x['mounting']) for x in a['cable']['records']if x['accepted'])
cable['priorReversibleProofPreserved']=bool(exactOff) and prevCableReceipt['status']=='SCOPED_POSITIVE' and prevCableReceipt['sourceOffExactR14'] and prevCableReceipt['newReonExact']
cable['currentActualTouchAndSixSides']=all(q['cable']['returned']and len(set(q['cable']['hashes']))==6 for q in r.values()) and all(r[k]['cable']['touch']['returned']and len(set(r[k]['cable']['touch']['frames']))==6 for k in ('compact','portrait'))
ci={k:{n:metric(k+'-cable-'+n+'.png','compact-cable-'+n+'.png')for n in ['side-'+str(i)for i in range(6)]+['macro']}for k in ('hq','unbatched')}
cable['currentAtlas']=min(v['ssim']for v in ci['hq'].values())>=.995 and min(v['ssim']for v in ci['unbatched'].values())>=.999
cable['unchangedPhysicalReceivers']=all(q['state']['weatherIntegration']==oldOrbit[n]['state']['weatherIntegration']and q['state']['wetBounce']==oldOrbit[n]['state']['wetBounce']for n,q in r.items())
cable['native']=native
# Actual current unbatched selected masonry source, original geometry exact, native three-light macros current compare byte-exact original R15 HQ reference.
mc=r['unbatched']['masonryCurrent'];mr=J('baseline-r15-native-proof.json');oldMason={q['spec']['id']:q for q in mr}['source']['state']['masonry'];masonry={}
masonry['exactOriginalSourceR15']=direct['source-test.json']['exact'] and all(q['mechanical']['masonry']['records']==oldMason['records']for q in r.values())
masonry['topology']=all(q['mechanical']['masonry']['allClosed']and q['mechanical']['masonry']['changedMeshCount']==177 for q in r.values()) and prevMasonry['gates']['topology']
masonry['currentFullSourceReversible']=mc['pairs']['on']!=mc['pairs']['off']and mc['pairs']['on']==mc['pairs']['reon']and [mc[n+'State']['mode']for n in ('on','off','reon')]==[1,0,1] and all(mc[n+'State']['records']==oldMason['records']for n in ('on','off','reon'))
masonry['sourceAB']=metric('unbatched-masonry-on.png','unbatched-masonry-off.png')['changed3']>100
macro={}
for k,rows in mc['macros'].items():
 macro[k]={}
 for light in ('lit','neutral','rotated'):
  f='unbatched-masonry-'+k+'-0-'+light+'.png';h='../drowned-city-reference-round15/hqmacro-'+k+'-'+light+'.png';prev='../drowned-city-reference-round15/masonry-source-'+k+'-1-0-'+light+'.png'
  macro[k][light]={'repeatExact':rows[0][light]==rows[2][light],'actualAB':metric(f,'unbatched-masonry-'+k+'-1-'+light+'.png'),'priorExactSameSource':sha(f)==sha(prev),'priorHQComparison':metric(f,h)}
masonry['macros']=all(v['repeatExact']and v['actualAB']['changed3']>100 and v['priorExactSameSource']and v['priorHQComparison']['ssim']>=.995 for q in macro.values()for v in q.values())
masonry['optimization']=min(v['ssim']for v in m['hq_vs_compact'].values())>=.995 and min(v['ssim']for v in m['compact_vs_unbatched'].values())>=.999 and prevMasonry['gates']['optimization']
# Prior real masonry touches remain identical physical source; current actual eight-class tap/macro receipt includes stone and arch.
w=J('water-native-proof-r16.json');mats={q['id']:q for q in w['materials']};masonry['touch']=prevMasonry['gates']['touch']and all(not mats[k].get('miss') and mats[k].get('stable') and mats[k].get('returned')=={'pos':[.2,1.48,8.45],'yaw':-.055,'pitch':.034,'inspect':False,'selected':None,'dist':None}for k in ('stone','arch'))
masonry['native']=native and not w['errors']and not w['external']
masonry['nestedSourceOffExact']=bool(exactOff) and prevMasonry['gates']['clockAndCableOffExact']
out={'status':'SCOPED_POSITIVE'if all(all(x.values())for x in (clock,masonry,cable))else'NEEDS_REWORK','artifactSHA256':sha('Drowned-City-Surface-Forge-compact.html'),'sourceRevertChain':{'R16TramOffExactR15':bool(exactOff),'R15CableOffExactR14AndCombinedClockOffExactR13':prevClock['gates']['nativeExactOffOn'],'scope':'Independent exact candidate #405 source off existing R15; prior R15 native source off independently checked. Current selected mechanical actual source state and targeted controls rerun, not new full independent #404 replay.'},'clock':{'gates':clock,'priorReceiptSHA256':sha('baseline-r15-clock-preservation-r15-receipt.json'),'routeComfort':prevClock['routeComfort']},'cable':{'gates':cable,'priorReceiptSHA256':sha('baseline-r15-cable-integration-r15-receipt.json'),'currentOpt':ci,'actualVisiblePostBatchChildMeshes':{n:q['mechanical']['cable']['meshCount']for n,q in r.items()},'preBatchActualSourceMeshCount':r['compact']['state']['cableSource']['meshCount'],'scope':'Current actual source records same R15; post-batch visible groups counted separately, never mistake merged source meshes for missing source geometry.'},'masonry':{'gates':masonry,'priorReceiptSHA256':sha('baseline-r15-masonry-integration-r15-receipt.json'),'currentMacroPairs':macro,'currentSourceAB':metric('unbatched-masonry-on.png','unbatched-masonry-off.png')},'limits':'Current source preservation gate, prior independent source proof retained exactly; no new full clock-only or cable-only off replay with changed material. No physical iPhone, art acceptance or all-dynamic collision.'}
json.dump(out,open('mechanical-preservation-r16-receipt.json','w'),indent=2);print(out['status'],clock,cable,masonry)
