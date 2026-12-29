from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image
J=lambda f:json.load(open(f));sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
base=J('baseline-r14-clock-integration-r14-receipt.json');priorNative={q['spec']['id']:q for q in J('baseline-r14-clock-native-proof.json')};current={q['spec']['id']:q for q in J('cable-native-proof-all.json')};r=J('orbit-native-r15.json');m=J('pixel-proof-r15.json');old=J('clock-preserve-r15-native.json')
c=current['on']['state'];off=current['off']['state'];oldGeom=priorNative['off']['frames'];source=c['clockComposition'];prior=priorNative['on']['state']['clockComposition'];gates={}
# Original selected clock source and actual final post-masonry collision receipt are repeated in current cable ON/OFF. Cable independently rejects physical contact with original meshes.
gates['preservedSourceIdentity']=source['sourceIdentity']==source['afterIdentity']==prior['sourceIdentity']==off['clockComposition']['sourceIdentity'] and source['sourceIdentity']['meshes']==292 and source['supportIdentity']==source['supportAfter']==prior['supportIdentity']
gates['nativeExactOffOn']=old['frames']['hero']==oldGeom['hero'] and old['frames']['semantic']==oldGeom['semantic'] and old['frames']['depth']==oldGeom['depth'] and current['on']['frames']['hero']==current['reon']['frames']['hero'] and current['off']['frames']['hero']==current['r14']['frames']['hero']
gates['selectedActualCollision']=source['finalMasonryCheck']==prior['finalMasonryCheck'] and source['finalMasonryCheck']['selected']['valid'] and not source['finalMasonryCheck']['selected']['collision']['overlaps'] and len(source['finalMasonryCheck']['old']['collision']['overlaps'])>=12
gates['sourceMapsExact']=c['clockMaterials']==off['clockMaterials']==priorNative['on']['state']['clockMaterials']==current['hq']['state']['clockMaterials']
gates['sourceLightTargetOnly']=c['clockLight']==off['clockLight']==priorNative['on']['state']['clockLight']
gates['protectedSource']=all(c[k]==off[k]==priorNative['on']['state'][k]for k in ['architecture','surfaceDigest','bankCobbles','debrisGroundContacts','legacyMaps','materialHashes','cityBatch','windows','clockTerrain','clockPier','clockRubble'])
gates['actualRouteSafe']=all(q['state']['route']==priorNative['on']['state']['route']and q['state']['route']['collisionHits']==0 for q in r.values()) and all(all(not st['contact']for st in x['steps']) and x['displacement']>.05 for x in J('key-route-r15-proof.json')['runs'])
# Verify exact current actual selection/occlusion masks for major models compared to fresh cable-OFF R14 and source composition receipt.
def solid(p):
 s=np.asarray(Image.open(p).convert('RGB'));return {'clock':(s[:,:,2]>180)&(s[:,:,0]<50)&(s[:,:,1]<50),'kiosk':(s[:,:,1]>180)&(s[:,:,0]<50)&(s[:,:,2]<50)}
a,b=solid('cableproof-on-semantic.png'),solid('cableproof-off-semantic.png')
gates['compositionImproved']=all(np.array_equal(a[k],b[k])for k in a) and int(a['clock'].sum())==base['composition']['after']['clockPixels'] and int(a['kiosk'].sum())==base['composition']['after']['kioskVisible'] and base['gates']['compositionImproved']
art=J('art-review-r15-receipt.json');gates['noNewFixedSemanticFlags']=not art['R14toR15SemanticRegression']['newFlags']
gates['inheritedMasks']=all(art['source_reon_exact'].values())and all(not d['flags']for d in art['waterOpticsPairs']) and not art['wetBounce']['flags'] and not any('source:'in z for z in art['gate']['diagnostic_flags'])
warm=J('local-contrast-r15-receipt.json');gates['warmPhysicalSource']=warm['status']=='SCOPED_WARM_POSITIVE' and c['localContrast']['warm']['receivers']==priorNative['on']['state']['localContrast']['warm']['receivers']
win=J('window-qa.json');gates['windowLocal']=all(q['outsidePixels']==0 for q in win['nativeLocalMasks'].values()) and win['nativeHQCompact']['passed']
weather=J('weather-fog-diagnostics-r15.json');gates['weatherAndFog']=weather['fog']['technicalDensityPass']and weather['rain']['technicalContactPass'] and c['weather']['roofRain']['narrowAudit']['mismatches']==0
gates['wetBouncePhysical']={k:v for k,v in c['wetBounce'].items()if k!='tested'}=={k:v for k,v in priorNative['on']['state']['wetBounce'].items()if k!='tested'}
gates['matchedOpt']=min(v['ssim']for n,v in m['hq_vs_compact'].items()if n.startswith('clock')or n=='hero')>=.995 and min(v['ssim']for n,v in m['compact_vs_unbatched'].items()if n.startswith('clock')or n=='hero')>=.999
gates['sixSidesAndReturn']=all(q['roots']['clock']['returned']and len(set(q['roots']['clock']['hashes']))==6 for q in r.values()) and all(r[k]['taps']['clock']['returned']and len(set(r[k]['taps']['clock']['hashes']))==6 for k in ('compact','portrait'))
gates['native']=not old['errors']and not old['external'] and all(not q['errors'] and not q['external']for q in r.values()) and all(not q['errors'] and not q['external']for q in current.values())
out={'status':'SCOPED_POSITIVE'if all(gates.values())else'NEEDS_REWORK','gates':gates,'sourceR14ReceiptSHA256':sha('baseline-r14-clock-integration-r14-receipt.json'),'artifactSHA256':sha('Drowned-City-Surface-Forge-compact.html'),'currentClockSource':source,'freshCombinedOffExactR13':gates['nativeExactOffOn'],'scope':'R15 no new clock geometry; current selected actual source/old local negative, actual major current visible masks, full current native side/touch/contacts, fresh combined clock-and-cable OFF exact older R13 and independent cable OFF exact selected R14. Prior R14 selected composition proof retained. Not a duplicate fresh clock-only-off with cable present.','routeComfort':base['route']['provisionalMargin'],'clockVisibleCurrent':int(a['clock'].sum()),'kioskVisibleCurrent':int(a['kiosk'].sum()),'limits':'Provisional .9m comfort and literal .603m remain failed, no full all-object collision or art acceptance.'}
json.dump(out,open('clock-preservation-r15-receipt.json','w'),indent=2);print(out['status'],gates)
