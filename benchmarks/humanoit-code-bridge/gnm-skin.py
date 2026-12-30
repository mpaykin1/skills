"""Prepare four-joint buffer from our exact previously generated GNM head recipe."""
import hashlib,sys,pathlib,numpy as np
p=pathlib.Path(sys.argv[1]);assert hashlib.sha256(p.read_bytes()).hexdigest()=='4f3a0dd8e7f54b2799b636d8f81f2950b04b544c7157acae7854c20efd278bbe'
z=np.load(p);o=z['offsets'];inds=z['joint_indices'];w=z['weights'];n=len(o)-1;assert np.max(np.diff(o))<=4
j=np.zeros((n,4),np.uint16);a=np.zeros((n,4),np.float32)
for i in range(n):
 k=o[i+1]-o[i];j[i,:k]=inds[o[i]:o[i+1]];a[i,:k]=w[o[i]:o[i+1]]
with open('head-weights-fixture.bin','wb') as f:f.write(j.tobytes());f.write(a.tobytes())
assert np.max(np.abs(a.sum(1)-1))<1e-6
