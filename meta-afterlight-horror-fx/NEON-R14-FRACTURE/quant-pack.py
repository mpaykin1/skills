"""Exact 1/4096 m local-grid transport, HQ preserved and audited."""
from pathlib import Path
import json,hashlib,zlib,numpy as np,zstandard as z
p=Path('panels.bin');b=p.read_bytes();a=np.frombuffer(b,'u1').reshape(-1,20);panels=json.load(open('panels.json'));out=bytearray();decoded=a.copy();err=0.;newDegenerate=0;exceptions=[];restoredGroups=0;grid=16384
for q in panels:
 start=q['offset'];end=start+q['vertices'];v=a[start:end,:12].copy().view('<f4').reshape(-1,3);o=np.array(q['origin'],dtype=np.float64)
 local=np.rint((v-o)*grid).astype(np.int64);assert local.min()>=-32768 and local.max()<=32767
 rec=(o+local/grid).astype('<f4')
 # Preserve every original welded position group when quantized coordinates
 # collapse, or when any original nondegenerate triangle becomes degenerate.
 uv,inv=np.unique(v,axis=0,return_inverse=True);first=np.full(len(uv),len(v),dtype=np.int64);np.minimum.at(first,inv,np.arange(len(v)))
 q0=local[first];_,qinv,qcounts=np.unique(q0,axis=0,return_inverse=True,return_counts=True);keep=qcounts[qinv]>1
 area=lambda t:np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)
 before=area(v.reshape(-1,3,3))
 for it in range(12):
  rec[keep[inv]]=v[keep[inv]]
  bad=(area(rec.reshape(-1,3,3))<1e-9)&(before>=1e-9)
  if not bad.any():break
  keep[np.unique(inv.reshape(-1,3)[bad].ravel())]=True
 else:raise AssertionError('quantization degeneracy not repaired')
 assert len(np.unique(rec[first],axis=0))==len(uv),'distinct source position groups'
 restoredGroups+=int(keep.sum())
 for k in np.flatnonzero(keep[inv]):exceptions.append((int(start+k),v[k].copy()))
 err=max(err,float(np.linalg.norm(rec-v,axis=1).max()))
 delta=np.column_stack([local.astype('<i2').view('u1').reshape(-1,6),a[start:end,12:]])
 out.extend(delta.tobytes());decoded[start:end,:12]=rec.view('u1').reshape(-1,12)
 newDegenerate+=int(((area(rec.reshape(-1,3,3))<1e-9)&(before>=1e-9)).sum())
 d=q.copy();d['lo']=rec.min(0).tolist();d['hi']=rec.max(0).tolist();q.update(d)
assert err<.00006 and newDegenerate==0
import struct
baseBytes=len(out)
for i,v in exceptions:out.extend(struct.pack('<I3f',i,*v))
r=decoded.tobytes();Path('panels-hq.bin').write_bytes(b);Path('panels-compact.bin').write_bytes(out);Path('panels-compact-decoded.bin').write_bytes(r);Path('panels-compact.json').write_text(json.dumps(panels,indent=2))
v,ix,inv=np.unique(decoded,axis=0,return_index=True,return_inverse=True);order=np.argsort(ix);ri=np.empty(len(order),np.uint32);ri[order]=np.arange(len(order));v=v[order];i=ri[inv];i=i.astype('<u2' if len(v)<=65536 else '<u4');assert v[i].tobytes()==r
co=z.ZstdCompressor(level=20);d={'maxPositionErrorM':err,'grid':grid,'newDegenerate':newDegenerate,'exceptionCount':len(exceptions),'restoredWeldGroups':restoredGroups,'baseBytes':baseBytes,'hqBytes':len(b),'compactBytes':len(out),'hqZ20':len(co.compress(b)),'compactZ20':len(co.compress(out)),'compactDecodedSHA':hashlib.sha256(r).hexdigest(),'transportSHA':hashlib.sha256(out).hexdigest(),'rawSHA':hashlib.sha256(r).hexdigest(),'rawCRC':zlib.crc32(r),'vertexCRC':zlib.crc32(v.tobytes()),'indexCRC':zlib.crc32(i.tobytes()),'verts':len(v),'indices':len(i),'indexBytes':i.dtype.itemsize,'indexedBytes':v.nbytes+i.nbytes,'rawBytes':len(r),'rawZ20':len(co.compress(out))};Path('quant-receipt.json').write_text(json.dumps(d,indent=2));print(d)
