import json,hashlib,pathlib
p=pathlib.Path('.')
def sha(f):return hashlib.sha256((p/f).read_bytes()).hexdigest()
raw=json.loads((p/'rain-native-proof.json').read_text())
out={'rawNativeProofSHA256':sha('rain-native-proof.json'),'sourceGeometryReceipt':sha('quick-probe.json'),'allRuns':[],'scope':'Reduced exact native proof receipts; raw local output repeats immutable source anchors and material state for each phase; no raw screenshots or owner references published.'}
for r in raw['runs']:
 q=r['probes'][0]
 out['allRuns'].append({'artifactSha256':r['artifactSha256'],'mode':r['mode'],'poses':r['poses'],'frames':r['frames'],'pairs':r['pairs'],'sourceReceipt':{k:v for k,v in q.items() if k not in ['anchors','samples']},'runtimePhaseProbes':[{k:v for k,v in x.items() if k in ['time','frames','active','dripActive','contactsActive','leakage','negative','temporaryTriangleIndexReleased']} for x in r['probes']],'negativeBypassLeakage':r['neg'],'route':r['state']['route'],'errors':r['errors'],'external':r['external']})
(p/'rain-native-proof-summary.json').write_text(json.dumps(out,indent=2))
