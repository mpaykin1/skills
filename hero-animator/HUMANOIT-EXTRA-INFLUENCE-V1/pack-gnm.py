"""Prepare actual authorized GNM recipe weights; no model assets copied to output code package."""
from pathlib import Path
import sys,hashlib,numpy as np,struct
root=Path(sys.argv[1]); out=Path(sys.argv[2])
spec=[('body','fb64603434168c143d6817cfe54436d06260560f66951c4ba186ecff30c71b80',88),('head','4f3a0dd8e7f54b2799b636d8f81f2950b04b544c7157acae7854c20efd278bbe',4)]
for name,pin,njoint in spec:
 p=root/f'{name}-recipe.npz'; assert hashlib.sha256(p.read_bytes()).hexdigest()==pin
 z=np.load(p,allow_pickle=False);o=z['offsets'];idx=z['joint_indices'];w=z['weights'];counts=np.diff(o);n=len(counts)
 assert np.max(counts)<=8 and np.max(idx)<njoint
 j=np.zeros((n,8),dtype='<u2');a=np.zeros((n,8),dtype='<f4')
 for i in range(n):
  s,e=int(o[i]),int(o[i+1]);j[i,:e-s]=idx[s:e];a[i,:e-s]=w[s:e]
 assert np.array_equal(a[a!=0],w) and np.all(np.isfinite(w))
 # Real associated control bind positions; these are diagnostic anchors, not surface vertices.
 bind=z['bind_joints'][0]
 if name=='body':
  h=root/'body-helper-metadata.npz';assert hashlib.sha256(h.read_bytes()).hexdigest()=='868975c8c9572a25db6d7413023c15965a3a8060520538b42d14c095602a0a63'
  helper=np.load(h,allow_pickle=False); bind=bind[helper['deformation_rig_control_joint_indices']]
 bind=np.asarray(bind,dtype='<f4');assert bind.shape==(njoint,3)
 blob=struct.pack('<II',n,njoint)+j.tobytes()+a.tobytes()+bind.tobytes()
 (out/f'{name}-diagnostic.bin').write_bytes(blob)
 print(name,n,njoint,hashlib.sha256(blob).hexdigest(),np.unique(counts,return_counts=True))
