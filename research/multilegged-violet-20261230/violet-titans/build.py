import numpy as np,base64,hashlib,json,os
from pathlib import Path
from PIL import Image
import struct
S=Path(os.environ.get('VIOLET_SOURCE_DIR','../violet-hero-source')); baseline=Path('baseline');baseline.mkdir(exist_ok=True)
cfg={
'mountain-17':dict(leg=.40,head=.785,headX=.105,tower=.72,armX=.16,doorZ=.075,bodyY=.64,hip=.087,knee=.225,ankle=.048,hipY=.39,row=.25,bodyScale=1.2),
'rootwood-83':dict(leg=.36,head=.743,headX=.10,tower=.70,armX=.125,doorZ=.059,bodyY=.61,hip=.064,knee=.215,ankle=.046,hipY=.365,row=.235,bodyScale=1.4),
'foundry-109':dict(leg=.435,head=.843,headX=.118,tower=.78,armX=.19,doorZ=.088,bodyY=.70,hip=.10,knee=.245,ankle=.052,hipY=.43,row=.267,bodyScale=1.13)}
def b64(x):return base64.b64encode(x).decode()
for key,k in cfg.items():
 p=np.fromfile(S/(key+'-pos.bin'),'float32').reshape(-1,3); H=p[:,1].max();p=p/H
 n=np.fromfile(S/(key+'-normal.bin'),'float32').reshape(-1,3);uv=np.fromfile(S/(key+'-uv.bin'),'float32').reshape(-1,2);i=np.fromfile(S/(key+'-idx.bin'),'uint32').reshape(-1,3)
 l=np.load(key+'-components.npy');lists={x:[] for x in ['head','front','back','ornament','legL','legR']}
 for j in np.unique(l):
  v=p[l==j]; c=v.mean(0); lo=v.min(0);hi=v.max(0);x,y,z=c
  if y<k['leg'] and abs(x)>.018 and abs(x)<k['armX'] and (hi[1]<k['leg']+.075 or len(v)==400):
   r='legL' if x<0 else 'legR'
  elif y>=k['head'] and (abs(x)<k['headX'] or y>k['head']+.17):
   r='head'
  elif y>=k['tower'] and abs(x)>=k['headX'] and z<k['doorZ']*.85:
   r='ornament'
  elif y>=k['leg']-.025 and y<k['head']+.075 and (abs(x)<k['armX'] or z>=k['doorZ']*.92):
   r='front'
  else: continue
  lists[r].append(int(j))
  if r=='front' and len(v) in (167,200) and abs(x)<.035 and abs(z)<.045 and hi[1]-lo[1]>.04:
   lists['back'].append(int(j))
 # output region preserving source geometry and UV, int16 quant plus strict bound
 out={}; report={}
 for r,sel in lists.items():
  mask=np.isin(l,sel);tri=i[mask[i].all(1)]
  selidx=np.unique(tri); remap=np.full(len(p),-1,np.int32);remap[selidx]=np.arange(len(selidx)); ix=remap[tri].astype('<u2')
  v=p[selidx].copy(); nn=n[selidx].copy()
  if r in ('legL','legR'):
   # remove laterally offset in original legs: all four meshes share the authored paws
   side=-1 if r=='legL' else 1; v[:,0]-=side*k['hip']; v[:,1]-=v[:,1].min()
  elif r=='back':
   # genuine torso core shell turned horizontally; no duplicate door. y-> -z and z->y, proper rotation
   v=v[:,[0,2,1]];v[:,2]=-(v[:,2]-k['bodyY']+.10)
   nn=nn[:,[0,2,1]];nn[:,2]*=-1
  q=np.rint(v*30000).astype('<i2'); nq=np.rint(np.clip(nn,-1,1)*127).astype('i1');uq=np.rint(uv[selidx]*32767).astype('<i2')
  packet=b''.join([struct.pack('<II',len(v),len(ix.flatten())),q.tobytes(),nq.tobytes(),uq.tobytes(),ix.tobytes()])
  out[r]=b64(packet);report[r]={'components':len(sel),'vertices':len(v),'triangles':len(ix),'min':v.min(0).tolist(),'max':v.max(0).tolist(),'quantizationMax':float(np.max(np.abs(q/30000-v)))}
 maps=[b64((S/f'map{j}.bin').read_bytes()) for j in range(4)]
 (baseline/(key+'-asset.mjs')).write_text('export default '+json.dumps({'key':key,'params':k,'regions':out,'maps':maps,'sourceHash':hashlib.sha256((S/(key+'.bin')).read_bytes()).hexdigest()},separators=(',',':')))
 (Path(key+'-source.json')).write_text(json.dumps({'source':key,'sourceSHA':hashlib.sha256((S/(key+'.bin')).read_bytes()).hexdigest(),'sourceVerts':len(p),'sourceTriangles':len(i),'regions':report},indent=2))
 print(key,[(r,report[r]['vertices'],report[r]['triangles']) for r in out])
