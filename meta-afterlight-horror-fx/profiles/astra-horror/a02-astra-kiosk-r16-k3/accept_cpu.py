from pathlib import Path
from datetime import datetime,timezone
import hashlib,json
p=Path(__file__).resolve().parent
d=json.loads((p/'cpu-kiosk.json').read_text());c=json.loads((p/'cpu-kiosk-cache-replay.json').read_text());pr=d['sourceProof'];pa=pr['actualPanelRayTests'];s=d['sourceControl'];t=pr['solidGeometry']
tests={
 'ExactR16Input':d['base']=='d984ba6f7d7db6f6a77f488e2fbe031dbd295db6',
 'Off/source and reOn hashes':all(q['unchangedOFF'] and q['reON'] and q['on']['h']!=q['before']['h'] for q in [d,c]),
 'Negative baseline all 16 center rays hit wrong slab':len(pa)==16 and all(x['old']['name']=='raised framed lower panel' for x in pa),
 '16 real see-through rim apertures and physical field receiver 21 mm behind current rim':all(x['throughFrame'] and x['fieldVisible'] and abs(x['measuredRecess']-.021)<.000005 for x in pa),
 '32 closed intentional sheets and panel frames, matched orientation and positive volume':len(t)==32 and all(x['nonTwo']==0 and x['unpairedWinding']==0 and x['volM3']>0 for x in t),
 '5 physical ticket punch feet/table samples agree within 1 micrometre':len(pr['deskContact'])==5 and max(x['tableTop'] for x in pr['deskContact'])-min(x['tableTop'] for x in pr['deskContact'])<.000001,
 '42 windows retain actual positions/normals/indices':pr['optics']['panes']==42 and all(q['allGlassPositionsNormalsIndicesUnchanged'] for q in [d,c]),
 'Area lamp rays include both blocked, all-clear and partial controls':pr['optics']['traces']==6048 and min(pr['optics'][i] for i in ['clearCells','shadowedCells','penumbraCells'])>0,
 'Physically disabled light zeros local scatter, restored donor energy >0':s['dark']['wickGain']==0 and s['lit']['wickGain']>0,
 'Actual authored LUT equals accelerated cache and same selected geometry':c['lutHash']==d['lutHash'] and c['on']['h']==d['on']['h'] and c['sourceControl']['lit']['cacheUsed'] and not s['lit']['cacheUsed'],
 'Direct near-water negative and mediated mirror path separated':d['isolatedNearWater']['clear']==0 and d['indirectRelay']['positive']>0,
 'Exact unchanged inherited source position/energy/target and clear centre':all(q['wetReceiverCorrection']['status']=='CPU_EXACT_CENTRE_PATH' and q['wetReceiverCorrection']['centre']['exact'] and q['wetReceiverCorrection']['sourceExactlyUnchanged'] and q['wetReceiverCorrection']['newTargetPlaneErrorM']<.000001 for q in [d,c]),
 'Physical receiver footprint independently verified':all(q['sourceProof']['stats']['coneSupportCount']==34 and len(q['sourceProof']['stats']['protectedWetReceivers'])==2 and q['wetReceiverCorrection']['cone']['oldMaterialSamples']==34 and q['wetReceiverCorrection']['cone']['exactOldMaterialSurfaceSamples']==33 and q['wetReceiverCorrection']['cone']['weightedExactReceiverRetention']>.97 for q in [d,c]),
 'Inherited 17 warm source/view ray pairs remain clear':all(q['wetReceiverCorrection']['legacyWarm']['oldClear']==q['wetReceiverCorrection']['legacyWarm']['newClear']==17 and not q['wetReceiverCorrection']['legacyWarm']['lost'] for q in [d,c])}
assert all(tests.values()),tests
files=['README.md','build_kiosk.py','cpu.py','cpu-proof-tail.mjs','wet-receiver-audit-tail.mjs','accept_cpu.py','kiosk-study.mjs','kiosk-light-cache.mjs','native-frozen.cjs','native-k3-l12-scout.cjs','native-review.py','cpu-kiosk.json','cpu-kiosk-cache-replay.json','wet-receiver-cpu.json','wet-receiver-cpu-cache.json','wet-receiver-k3a-partial.json','Drowned-City-Surface-Forge-compact.html','Drowned-City-Surface-Forge-hq.html']
proof={'project':'META Afterlight / Drowned City A02','task':'A02-ASTRA-KIOSK-C26-L10','version':'kiosk K3 physically protected inherited receiver','producer':'Astra 6.2','source':d['base'],'timeUTC':datetime.now(timezone.utc).isoformat(),'stage':'verified CPU source correction after K2 native rejection; no native K3 proof','criteria':{'C26':'NEEDS_REWORK','L10':'NEEDS_REWORK'},'checks':tests,'closedOf85New':0,'nativeScreenshots':0,'ownerAcceptance':False,'next':'Priority L12 native scout: same original 8 masks, verify >=41.356 unchanged criterion threshold without moving source; K3 HQ/compact, portrait, touch and source A/B must be redone. No integration until full native proof and no widened thresholds.','manifest':{n:{'bytes':(p/n).stat().st_size,'sha256':hashlib.sha256((p/n).read_bytes()).hexdigest(),'gitBlob':hashlib.sha1(b'blob '+str((p/n).stat().st_size).encode()+b'\x00'+(p/n).read_bytes()).hexdigest()} for n in files}}
(p/'checkpoint.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n');print('checks',len(tests),'files',len(files),'LUT',d['lutHash'])
