from pathlib import Path
import hashlib,json,zipfile,statistics,shutil
r=Path('.');load=lambda p:json.loads((r/p).read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
pack=load('packing-proof.json');dec=load('decoded-proof.json');p=load('offline/pairs-proof.json');d=load('offline/diagnostic-proof.json');a=load('offline/auto-compare-receipt.json');old=load('../w19/offline/pairs-proof.json');m=[load('offline/'+x['name']+'-receipt.json') for x in p]
assert len(p)==len(d)==len(m)==4 and len(a)==8
assert all(all(x['exact'].values()) for x in p+d)
assert all(x['rows']['source']['hashes']==y['rows']['candidate']['hashes'] for x,y in zip(p,old))
assert all(not x['errors'] and not x['external'] and x['autoMotion'] and x['textureReady'] for x in a)
assert all(not x['errs'] and x['external']==0 and x['inspection']['realOrbit'] and x['inspection']['realPinch'] and all(c['framesDiffer'] for c in x['clips']) for x in m)
timing={}
for k in ['source','candidate']:
 x=[v for v in a if v['kind']==k];timing[k]={t:{'min':min(v[t] for v in x),'median':statistics.median(v[t] for v in x),'max':max(v[t] for v in x)} for t in ['readyMs','firstFrameMs']}
report={'pass':'W20 exact unchanged W19 runtime bootstrap transport','sourceW19':{'commit':'805cd369cd6eb3562b243f938bf79ed7c33a5a2e','pr':425,'sourceOverlayLibrary':'libfile_724f6548c8808191ab4c567c3e0d2d27','sourceOverlaySHA':'f827cceaffcc624b81f1f93012ff6f17b80f4ff429dbcc3bc5d8ebc6d4b3a7cf'},'fullHTMLBefore':sum(x['sourceBytes'] for x in pack),'fullHTMLAfter':sum(x['candidateBytes'] for x in pack),'saved':79360,'percentSaved':100*79360/5071111,'runtimeSourceBytesExact':613723,'allModelBinaryPayloadsExact':100,'runtimeGzipBytes':159235,'runtimeZstdBytes':139338,'bootstrapGzipBytes':3363,'malformedCodecControls':sum(len(x['negative']) for x in dec),'freshW19BaselineHashesExactToFrozenW19':True,'actualUninstrumentedNativePairs':sum(len(x['rows']['candidate']['hashes']) for x in p),'actualDiagnosticMacroPairs':sum(len(x['rows']['candidate']['frames']) for x in d),'original120HzPoseGroups':sum(x['rows']['candidate']['count'] for x in d),'originalClips':sum(len(x['rows']['candidate']['st']['clips']) for x in p),'manualModels':4,'coldPortraitComparisons':len(a),'manualMovingClipPairs':sum(len(x['clips']) for x in m),'nativeErrorsOrExternalRequests':0,'coldTimingMS':timing,'physicalIPhoneVerified':False,'targetUnder500000Each':False,'scope':'Single software SwiftShader cold context per source/candidate; sequential order, CPU contention; no performance improvement claim. Model/animation/runtime source unchanged; transport only.'}
report['models']=[{'name':x['name'],'bytes':x['candidateBytes'],'sha256':x['candidateSHA']} for x in pack]
(r/'proof.json').write_text(json.dumps(report,indent=2));print(report)
stage=r/'github-stage';stage.mkdir(exist_ok=True)
files=['README.md','LICENSE-fzstd','bootstrap.mjs','bootstrap.bundle.js','build.py','verify.mjs','packing-proof.json','decoded-proof.json','inspect.py','bench.py','bench_order.py','morph_bench.py','build_release.py','proof.json']+[str(f) for f in (r/'offline').glob('*.cjs')]+[str(f) for f in (r/'offline').glob('*proof.json')]+[str(f) for f in (r/'offline').glob('*receipt.json')]
for f in files:
 p=stage/f;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r/f,p)
(stage/'NATIVE-ACCEPTANCE.md').write_text('W20 passed fresh native comparison vs W19, all 96 uninstrumented PNG hashes, 24 diagnostic macro pairs, 3288 pose hashes and 16 original clips, 4+4 cold software portrait starts, 4 manual touch/landscape/portrait. Earlier CPU HOLD README is historical. No speedup or physical iPhone claim. See proof.json.\n')
(stage/'SKILL-SUPPLEMENT.md').write_text('## W20 exact runtime startup transport\nFor existing exact source-authentic standalone HTML, losslessly replace the inline runtime gzip with Zstd only if full size benefits after bootstrap. Pinned fzstd decoder bootstrap may use gzip through existing DecompressionStream; verify literal original runtime script and all existing payload bytes, checked encoded and decoded lengths and CRC32; bootstrap decoder global removed before runtime. Reject malformed and browser failures; compare fresh frozen native frames, all original pose samples and independent offline cold/gesture tests. W20 96 frames, 24 macros, 3288 original poses, 16 clips exact; software startup measured but no general speedup or physical iPhone claim. <500KB remains open. Code and receipts in wyvern-runtime-w20/.\n')
manifest={str(f.relative_to(stage)):{'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())} for f in stage.rglob('*') if f.is_file()};(stage/'MANIFEST.json').write_text(json.dumps(manifest,indent=2))
out=r/'Model-Compression-W20-Verified-Source-Overlay.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in stage.rglob('*'):
  if f.is_file():z.write(f,'skills/model-compression/wyvern-runtime-w20/'+str(f.relative_to(stage)))
with zipfile.ZipFile(out) as z:assert all(sha(z.read('skills/model-compression/wyvern-runtime-w20/'+p))==v['sha256'] for p,v in manifest.items())
print('overlay',len(manifest)+1,out.stat().st_size,sha(out.read_bytes()))
