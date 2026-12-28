"""Independent verification of actual R2 diagnostic archive. No frozen gate or threshold modification."""
from pathlib import Path
import json,zlib,hashlib,gzip
import numpy as np
P=Path(__file__).resolve().parent;D=P/'proof-r2-water-coverage'
data=(D/'native-proof.json').read_bytes();p=json.loads(data);raw=(D/'native-rgba.bin').read_bytes();sha=lambda a:hashlib.sha256(a).hexdigest()
assert sha(raw)==p['archiveSHA256']
A=[]
for r in p['records']:
 a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
 if r['base'] is not None: a^=A[r['base']]
 assert sha(a.tobytes())==r['rgbaSHA256'];A.append(a)
R={'scope':'Independent full-scene native black/white coverage diagnostic; separate physical classification only. Existing strict W04 normal mask remains FAIL, not a new acceptance.','artifact':p['diagnostic'],'original':p['original'],'nativeProofSHA256':sha(data),'archiveSHA256':sha(raw),'archiveBytes':len(raw),'allUniqueRawRGBAExact':True,'frames':len(p['frames']),'uniqueRGBA':len(A),'errors':p['errors'],'network':p['network'],'existingStrictGateStillFailed':True,'comparison':None}
if p['coverage'] is not None:
 get=lambda n:A[p['frames'][n]['record']][:,:,:3].astype(np.int16)
 a,b,B,Q=map(get,('normal-on','normal-arches-off','black-on','white-on'))
 changed=np.max(np.abs(b-a),2)>=3
 # Positive marker contribution is not a relaxed normal threshold: these are independently rendered water-only constant color alternatives at identical original depth/SDF/AA.
 marker=np.max(Q-B,2);negative=changed&(marker<=0)
 target=[]
 for x in range(324,332):
  y=294;target.append({'x':x,'y':y,'black':B[y,x].tolist(),'white':Q[y,x].tolist(),'delta':(Q[y,x]-B[y,x]).tolist(),'nonzeroVisibleWaterContribution':bool((Q[y,x]-B[y,x]>0).any()),'normalReflectionDelta':(b[y,x]-a[y,x]).tolist()})
 assert target==p['coverage']['targets']
 assert int(changed.sum())==p['coverage']['allChangedPixels']['changedAt3']
 assert int(negative.sum())==p['coverage']['allChangedPixels']['changedWithoutVisibleContribution']
 exact=lambda n,k: np.array_equal(get(n),get(k))
 assert (exact('black-on','black-arches-off')and exact('white-on','white-arches-off'))==p['coverage']['markersIndependentOfReflectionSource']
 expectedOn='c4b8d3077b319a3bd03d7422b61a1a747bc5c4f0279d2fad9c594b8490b52bac';expectedOff='39a0b956652e0dd07a029f879668235a584c0e91bcb64a6de6513131c0b41c13'
 R['comparison']={'diagnosticONMatchesUnmodifiedR2':p['frames']['normal-on']['pngSHA256']==expectedOn,'diagnosticOFFMatchesUnmodifiedR2':p['frames']['normal-arches-off']['pngSHA256']==expectedOff,'normalRestoreExact':p['frames']['normal-restored']['pngSHA256']==expectedOn,'blackAndWhiteEachSourceIndependent':p['coverage']['markersIndependentOfReflectionSource'],'targets':target,'allEightActualNonzeroCoverage':all(t['nonzeroVisibleWaterContribution']for t in target),'allChanged':p['coverage']['allChangedPixels'],'totalVisibleWaterContributionPixels':int((marker>0).sum()),'negativeMarkerAnyPixels':int((np.min(Q-B,2)<0).sum()),'scope':'Measured encoded visible color difference, not exact fractional MSAA coverage or scene-global art.'}
R['status']='PARTIAL_NATIVE_DIAGNOSTIC' if p['coverage'] is None else ('PHYSICAL_CLASSIFICATION_ONLY' if not R['errors'] and not R['network'] else 'DIAGNOSTIC_BLOCKED')
(P/'R18-WATER-R2-COVERAGE-NATIVE.json').write_text(json.dumps(R,indent=2)+'\n')
(P/'r2-coverage-native-proof.json.gz').write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
print(R['status'],R['frames'],R['uniqueRGBA'],R['archiveBytes'],R['errors']);print(json.dumps(R['comparison'],indent=2))
