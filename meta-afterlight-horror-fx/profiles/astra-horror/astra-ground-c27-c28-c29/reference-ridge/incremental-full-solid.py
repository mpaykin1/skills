"""Same physical completeness as full-pair pass when its source geometry bytes are unchanged. Never reuse just because a name/number is familiar. Requires actual archived clear G11 proof."""
from pathlib import Path as P
p=P(__file__).resolve().parent;src=p.parent/'a02-astra-ground-shell-repair';s=(p/'final-full-solid.py').read_text()
s=s.replace('import bpy,json,gzip,collections,os','import bpy,json,gzip,collections,os,hashlib')
s=s.replace('for i in range(N):\n bb=', """previous=load(p.parent/'a02-astra-ground-shell-repair'/'bank-self.input.gz')
prior=load(p.parent/'a02-astra-ground-shell-repair'/'all-solid-result.json')
assert not prior['aboveOneMM3'] and len(previous)==N==prior['newMeshes']
assert [q['name'] for q in previous]==[q['name'] for q in scene]
H=lambda b:hashlib.sha256(b).hexdigest()
rigSig=lambda q:H(np.asarray(q['p'],dtype='<f4').tobytes()+np.asarray(q['ix'],dtype='<u4').tobytes())
olds=list(map(rigSig,previous));news=list(map(rigSig,scene));changed=set(i for i,(u,v) in enumerate(zip(olds,news)) if u!=v);assert len(changed)>0
prevInput=p.parent/'a02-astra-ground-shell-repair'/'bank-self.input.gz'
newInput=p/'bank-self.input.gz'
provenance=dict(priorActualMeshInputSHA=H(prevInput.read_bytes()),actualMeshInputSHA=H(newInput.read_bytes()),priorClearProofSHA=H((p.parent/'a02-astra-ground-shell-repair'/'all-solid-result.json').read_bytes()),bedBaseSHA=H((donor/'axis-physical-bed-input.json.verified.gz').read_bytes()),milledBedDeltaSHA=H((donor/'axis-milled-floor.json').read_bytes()),changedOwners=[scene[i]['name'] for i in sorted(changed)],unchangedOwners=N-len(changed))
for i in range(N):
 bb=""")
s=s.replace("for n,(i,j) in enumerate(pairs):","allCandidates=len(pairs);pairs=[(a,b) for a,b in pairs if a in changed or b in changed];\nfor n,(i,j) in enumerate(pairs):")
s=s.replace("r=dict(method='Baked Float32 final new meshes plus exact physically milled floor. Brute-force all 3D AABBs, then actual independent Blender EXACT intersect; no solid class exempt, nominal tolerance 1mm3. Not existing-bed vs existing-bed.',","r=dict(method='Recalculate all 843752 3D bounds. Previously proven exact tests reused ONLY when both object Float32 positions and Uint32 indices match the independently verified G11 case; all surviving pairs touching a changed object are newly Boolean-tested incl all physical beds. Declared numerical tolerance 1mm³; inherited-existing-vs-existing excluded.',sourceProof=provenance,allCandidatePairs=allCandidates,reusedIdenticalNarrowPhase=allCandidates-len(pairs),")
s=s.replace("p/'all-solid-result.json'","p/'g12-exact-solid-delta.json'")
f=p/'verify-g12-solid.generated.py';f.write_text(s)
import subprocess
subprocess.run(['blender','-b','-t','1','--factory-startup','--python-exit-code','1','-P',str(f)],cwd=p,check=True)
