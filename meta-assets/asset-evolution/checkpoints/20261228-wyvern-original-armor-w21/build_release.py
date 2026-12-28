from pathlib import Path
import hashlib,json,zipfile,statistics,base64
r=Path('.');load=lambda p:json.loads((r/p).read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
pack=load('packing-proof.json');dec=load('decoded-proof.json');emb=load('embedded-proof.json');spec=load('armor-proof.json');p=load('offline/pairs-proof.json');d=load('offline/diagnostic-proof.json');a=load('offline/auto-compare-receipt.json');old=load('../w20/offline/pairs-proof.json');m=[load('offline/'+x['name']+'-receipt.json') for x in p]
assert len(p)==len(d)==len(m)==4 and len(a)==8
assert all(all(x['exact'].values()) for x in p+d)
assert all(x['rows']['source']['hashes']==y['rows']['candidate']['hashes'] for x,y in zip(p,old))
assert all(not x['errors'] and not x['external'] and x['autoMotion'] and x['textureReady'] for x in a)
assert all(not x['errs'] and x['external']==0 and x['inspection']['realOrbit'] and x['inspection']['realPinch'] and all(c['framesDiffer'] for c in x['clips']) for x in m)
timing={}
for k in ['source','candidate']:
 x=[v for v in a if v['kind']==k];timing[k]={t:{'min':min(v[t] for v in x),'median':statistics.median(v[t] for v in x),'max':max(v[t] for v in x)} for t in ['readyMs','firstFrameMs']}
before=sum(x['sourceBytes'] for x in pack);after=sum(x['candidateBytes'] for x in pack)
report={'pass':'W21 actual original source dorsal armor records + signed exact residuals','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW20':{'commit':'29ea746aaa44469e6085d59489c97ce0c6764f78','pr':427,'sourceOverlayLibrary':'libfile_06463e7879e8819188d94c3f51825cf0','sourceOverlaySHA':'b09c5acfa11f75f7733255e70abb722af86cd3e0ecf2d9288de9cf4a67e781ad'},'fullHTMLBefore':before,'fullHTMLAfter':after,'saved':before-after,'percentSaved':100*(before-after)/before,'sourceSpecPackedBefore':sum(x['oldPackedBytes'] for x in spec),'sourceSpecPackedAfter':sum(x['newPackedBytes'] for x in spec),'sourceRecordsGenerated':sum(x['generated'] for x in spec),'literalPredictedFields':sum(x['exactPredictedFields'] for x in spec),'allPredictedFields':sum(x['fields'] for x in spec),'maxSignedBitResidual':8,'actualSourceSpecRawBytesExact':sum(x['sourceRawBytes'] for x in spec),'actualDecodedAttributeArraysExact':sum(len(x['attrs']) for x in dec),'actualEmbeddedWorkerAttributeArraysExact':sum(len(x['attrs']) for x in emb),'allOtherModelDataAndRuntimeExact':True,'malformedCodecControls':sum(len(x['neg']) for x in dec),'freshW20BaselineHashesExactToFrozenW20':True,'actualUninstrumentedNativePairs':sum(len(x['rows']['candidate']['hashes']) for x in p),'actualDiagnosticMacroPairs':sum(len(x['rows']['candidate']['frames']) for x in d),'original120HzPoseGroups':sum(x['rows']['candidate']['count'] for x in d),'originalClips':sum(len(x['rows']['candidate']['st']['clips']) for x in p),'manualModels':4,'coldPortraitComparisons':len(a),'manualMovingClipPairs':sum(len(x['clips']) for x in m),'nativeErrorsOrExternalRequests':0,'coldTimingMS':timing,'physicalIPhoneVerified':False,'targetUnder500000Each':False,'scope':'Exact source-native record generation, prior W10 source approximation retained, no new authored animation or model style. Single software SwiftShader cold context per source/candidate under CPU contention, no speedup claim. Cross-engine floating-point CRC fail-closed; physical Safari not tested.'}
report['models']=[{'name':x['name'],'bytes':x['candidateBytes'],'sha256':x['candidateSHA']} for x in pack]
(r/'proof.json').write_text(json.dumps(report,indent=2));print(report)
root=r/'github-stage';root.mkdir(exist_ok=True);inputs={}
files=['README.md','LICENSE-Tailfin','generate_armor.mjs','compare.mjs','pack_armor.py','restore-armor.mjs','verify_armor.mjs','offline-scute-worker.mjs','build.py','verify_embedded.mjs','armor-proof.json','decoded-proof.json','packing-proof.json','embedded-proof.json','inspect_skin.mjs','skin_encode.mjs','scute_spec_bench.py','build_release.py','proof.json']+[str(p) for p in r.glob('offline/*.cjs')]+[str(p) for p in r.glob('offline/*proof.json')]+[str(p) for p in r.glob('offline/*receipt.json')]
for f in files:inputs[f]=(r/f).read_bytes()
for f in r.glob('*.zst'):
 b=f.read_bytes();enc=base64.b64encode(b).decode();parts=[]
 for k in range(0,len(enc),48000):
  p=f.name+f'.b64.part{k//48000:02d}';parts.append(p);inputs[p]=enc[k:k+48000].encode()
 inputs[f.name+'.manifest.json']=json.dumps({'path':f.name,'sha256':sha(b),'bytes':len(b),'parts':parts},indent=2).encode()
inputs['materialize.py']=b"""from pathlib import Path\nimport json,base64,hashlib\nr=Path(__file__).resolve().parent\nfor m in r.glob('*.zst.manifest.json'):\n j=json.loads(m.read_text());b=base64.b64decode(''.join((r/p).read_text() for p in j['parts']));assert len(b)==j['bytes'] and hashlib.sha256(b).hexdigest()==j['sha256'];(r/j['path']).write_bytes(b)\n"""
inputs['NATIVE-ACCEPTANCE.md']=b"""W21 accepted against exact W20: all 96 native scene frames, 24 diagnostic macro frames, 3288 original 120Hz poses and 16 clips exact, 4 manual offline touch/portrait/landscape and 4+4 normal cold portrait startups. Source oracle CRC passed in Chromium. Earlier CPU HOLD README is historical. No physical iPhone or speedup claim. See proof.json.\n"""
inputs['SKILL-SUPPLEMENT.md']=b"""## W21 exact source-native armor records\nFor authorized MIT Tailfin source form.py armor() main loop, reproduce original seeded Python Random MT19937 and source trunk/core geometry; do not invent substitute models. Preserve original captured 32-bit source record fields via signed exact ULP residual, verify entire restored source spec CRC and independent SHA, then verify all downstream positions, normal, UV, color, joint and weight arrays exact. Reject if cross-engine math oracle differs; do not claim hardware Safari. W21 generates 1067 original source records per family, remaining source records preserved via previous XOR columns. Native W21 vs W20 exact 96 frames, 24 macros, 3288 poses and 16 clips, 4 cold/manual offline. Full standalone target <500KB still open; no new design or runtime speed claim. Source/receipts in wyvern-original-armor-w21/.\n"""
for path,b in inputs.items():
 f=root/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
manifest={path:{'sha256':sha(b),'bytes':len(b)} for path,b in inputs.items()};(root/'MANIFEST.json').write_text(json.dumps(manifest,indent=2))
out=r/'Model-Compression-W21-Verified-Source-Overlay.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in root.rglob('*'):
  if f.is_file():z.write(f,'skills/model-compression/wyvern-original-armor-w21/'+str(f.relative_to(root)))
with zipfile.ZipFile(out) as z:assert all(sha(z.read('skills/model-compression/wyvern-original-armor-w21/'+path))==v['sha256'] for path,v in manifest.items())
print('overlay',len(inputs)+1,out.stat().st_size,sha(out.read_bytes()))
