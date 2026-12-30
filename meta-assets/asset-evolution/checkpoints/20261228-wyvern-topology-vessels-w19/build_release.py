from pathlib import Path
import json,hashlib,zipfile,base64
r=Path('.');sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(Path(p).read_text())
p=load('offline/pairs-proof.json');d=load('offline/diagnostic-proof.json');a=load('offline/auto-receipt.json');old=load('../w17/offline/pairs-proof.json');m=[load('offline/'+x['name']+'-receipt.json') for x in p];e=load('embedded-proof.json')
assert len(p)==len(d)==len(a)==len(m)==4
assert all(all(x['exact'].values()) for x in p+d)
assert all(x['rows']['source']['hashes']==y['rows']['candidate']['hashes'] for x,y in zip(p,old))
assert all(not x['errors'] and not x['external'] and x['autoMotion'] and x['textureReady'] for x in a)
assert all(not x['errs'] and x['external']==0 and x['inspection']['realOrbit'] and x['inspection']['realPinch'] and all(c['framesDiffer'] for c in x['clips']) for x in m)
report={'pass':'W19 combined W18 exact source topology + W19 exact captured vascular material transport','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','lastAcceptedW17':{'commit':'3479204531b5db73bb325e92964d1cd99360b48e','recoveryLibrary':'libfile_8aae143e4870819189ea6e4c85742ad4','recoverySHA':'01236d9fbea0e3ef44d49243211dd1df78e375f35ac9ae5bb289c37c057a5c92'},'W18GeometryPackedBytes':[680455,603638],'W19VesselPackedBytes':[84833,37975],'W17FullHTML':5390435,'W18CPUFullHTML':5299059,'W19FullHTML':5071111,'savedVsW17':319324,'percentSavedVsW17':100*319324/5390435,'allGeometryBytesExact':True,'allSourceVesselTupleBytesExact':140907,'actualCPUProceduralPBRChannelsExact':3,'actualCPUProceduralPBRBytesExact':38535168,'freshW17BaselineHashesExactToFrozenW17':True,'actualUninstrumentedNativePairs':sum(len(x['rows']['candidate']['hashes']) for x in p),'actualDiagnosticMacroPairs':sum(len(x['rows']['candidate']['frames']) for x in d),'original120HzPoseGroups':sum(x['rows']['candidate']['count'] for x in d),'originalClips':sum(len(x['rows']['candidate']['st']['clips']) for x in p),'manualAndColdModels':4,'manualMovingClipPairs':sum(len(x['clips']) for x in m),'nativeErrorsOrExternalRequests':0,'malformedCodecControls':31,'physicalIPhoneVerified':False,'targetUnder500000Each':False,'scope':'Combined W19 validated directly against W17 accepted. Intermediate W18 CPU exact only; do not promote intermediate as standalone native validated. No new motion, no new artistic approximation, no physical iPhone or FPS claim.'}
report['models']=[{'name':x['name'],'bytes':(f:=r/'offline'/f"{x['name']}-W19-Exact-Vessels.html").stat().st_size,'sha256':sha(f.read_bytes())} for x in e]
(r/'proof.json').write_text(json.dumps(report,indent=2));print(report)
# Source archives both prior holds plus current exact native receipts; stage in text-safe base64 parts for Git/GPT.
root=r/'github-stage';root.mkdir(exist_ok=True)
inputs={}
for folder,base in [('w18',Path('../w18')),('w19',r)]:
 for f in base.glob('*'):
  if f.is_file() and f.suffix in ['.md','.py','.mjs','.js','.json'] and f.name not in ['build_release.py']:inputs[f'{folder}/{f.name}']=f.read_bytes()
 for f in base.glob('LICENSE*'):inputs[f'{folder}/{f.name}']=f.read_bytes()
 for f in (base/'offline').glob('*'):
  if f.is_file() and ((f.suffix in ['.mjs','.cjs','.json']) and '.bundle' not in f.name):inputs[f'{folder}/offline/{f.name}']=f.read_bytes()
 for f in list((base/'recipes').glob('*.zst'))+list(base.glob('*.zst')):
  path=f'{folder}/{f.relative_to(base).as_posix()}';b=f.read_bytes();enc=base64.b64encode(b).decode();parts=[]
  for k in range(0,len(enc),48000):
   pn=path+f'.b64.part{k//48000:02d}';parts.append(pn);inputs[pn]=enc[k:k+48000].encode()
  inputs[path+'.manifest.json']=json.dumps({'path':path,'sha256':sha(b),'bytes':len(b),'parts':parts},indent=2).encode()
inputs['build_release.py']=(r/'build_release.py').read_bytes()
inputs['materialize.py']=b"""from pathlib import Path\nimport json,base64,hashlib\nr=Path(__file__).resolve().parent\nfor m in r.rglob('*.zst.manifest.json'):\n j=json.loads(m.read_text());b=base64.b64decode(''.join((r/p).read_text() for p in j['parts']));assert len(b)==j['bytes'] and hashlib.sha256(b).hexdigest()==j['sha256'];(r/j['path']).write_bytes(b)\n"""
inputs['SKILL-SUPPLEMENT.md']=b"""## W19 exact source topology and vascular detail transport\nFor authorized source-authentic animated assets, use W18 original index sequence predictor only when all raw geometry bytes SHA match, not merely triangle equivalence. Preserve original cyclic order via side stream, index format lane switch exact; reject invalid lengths, rotations and range. W19 captured wing strokes use prior endpoint references and exact signed residuals, preserve original q16 bytes and all procedural PBR output hashes. Combined W19 against W17: 96 native paired frames and 24 macro pairs exact, 3288 120Hz poses and 16 original clips, offline cold and gestures. Intermediate W18 was CPU-only and is not separate native release. Target <500K full HTML remains open. No new artistic quality, motion, physical phone or FPS claim. Recovery source W17 plus W18/W19 exact source recipes in wyvern-topology-vessels-w19.\n"""
# Correct status README from earlier CPU hold; retain prior proof file and explicit scope.
inputs['w19/NATIVE-ACCEPTANCE.md']=b"""W19 combined candidate passed direct fresh W17 native comparison, all 96 frames, 24 diagnostic macros, 3288 original pose groups, 16 clips and four cold/manual file:// models. W18 intermediate remains CPU-only. See w19/proof.json. Earlier CPU HOLD README is historical.\n"""
for path,b in inputs.items():
 f=root/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
manifest={path:{'sha256':sha(b),'bytes':len(b)} for path,b in inputs.items()};(root/'MANIFEST.json').write_text(json.dumps(manifest,indent=2))
out=r/'Model-Compression-W19-Verified-Source-Overlay.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in root.rglob('*'):
  if f.is_file():z.write(f,'skills/model-compression/wyvern-topology-vessels-w19/'+str(f.relative_to(root)))
with zipfile.ZipFile(out) as z:
 assert all(sha(z.read('skills/model-compression/wyvern-topology-vessels-w19/'+path))==v['sha256'] for path,v in manifest.items())
print('overlay',len(inputs)+1,out.stat().st_size,sha(out.read_bytes()))
