import json,pathlib,sys,time,importlib.util
import numpy as np
from scipy.ndimage import binary_fill_holes,distance_transform_edt
from scipy.spatial import cKDTree
from pathlib import Path
so=next(Path('pydeps/open3d/cpu').glob('pybind*.so'));spec=importlib.util.spec_from_file_location('pybind',so);o=importlib.util.module_from_spec(spec);spec.loader.exec_module(o)
src=Path('source-geometry');capt=Path('out');base=json.load(open(capt/'receipt.json'));meta=json.load(open(src/'receipt.json'))
target=Path('conservative-out');target.mkdir(exist_ok=True)
def get_source(k):
 positions=[];indices=[];off=0
 for j,m in enumerate(meta['entries'][k]['meshes']):
  p=np.fromfile(src/f'{k}-{j}.p',dtype='<f4').reshape(-1,3);i=np.fromfile(src/f'{k}-{j}.i',dtype='<u4').reshape(-1,3)
  assert len(p)==m['count'] and len(i)==m['faces']
  positions.append(p);indices.append(i+off);off+=len(p)
 return np.concatenate(positions).astype('f8'),np.concatenate(indices).astype('i4')
def xyz(v):return np.stack(np.where(v)[::-1],axis=1)
resolutions=[160,256,384]
receipts=json.load(open(target/"receipt.json"))["rows"] if (target/"receipt.json").exists() else []
for k,m in enumerate(base['entries']):
 p,i=get_source(k)
 d=np.array(m['dims']);org=np.array(m['origin']);pitch=m['pitch']
 raw=np.fromfile(capt/f'{k}.rgba',dtype='u1').reshape(*d[::-1],4)
 colpos=xyz(raw[:,:,:,3]>0);cols=raw[colpos[:,2],colpos[:,1],colpos[:,0],:];tree=cKDTree(org+(colpos+.5)*pitch)
 mesh=o.geometry.TriangleMesh();mesh.vertices=o.utility.Vector3dVector(p);mesh.triangles=o.utility.Vector3iVector(i)
 for res in resolutions:
  if any(x["pose"]==k and x["res"]==res for x in receipts):continue
  started=time.monotonic()
  if res==160: dd=d.copy();oo=org.copy();pp=pitch
  else:
   mi=p.min(0);ma=p.max(0);pp=(ma-mi).max()/(res-4);dd=np.ceil((ma-mi)/pp).astype(int)+4;oo=mi-2*pp
  v=o.geometry.VoxelGrid.create_from_triangle_mesh_within_bounds(mesh,pp,oo,oo+dd*pp)
  assert np.allclose(v.origin,oo),(v.origin,oo)
  occ=np.array([x.grid_index for x in v.get_voxels()],dtype=int)
  assert ((occ>=0)&(occ<dd)).all()
  mask=np.zeros(tuple(dd[::-1]),bool);mask[occ[:,2],occ[:,1],occ[:,0]]=True
  filled=binary_fill_holes(mask)
  cells=xyz(filled);dist,nearest=tree.query(oo+(cells+.5)*pp,workers=2);a=np.zeros((*dd[::-1],4),np.uint8);a[cells[:,2],cells[:,1],cells[:,0]]=cols[nearest]
  assert np.all(a[mask,3]==255) and np.array_equal(a[:,:,:,3]>0,filled)
  path=target/f'{k}-{res}.rgba';a.tofile(path)
  # verify actual conservative surface occupied from native source
  row={'clip':m['clip'],'t':m['t'],'pose':k,'res':res,'dims':dd.tolist(),'origin':oo.tolist(),'pitch':pp,'triangles':len(i),'nativeSurfaceVoxels':int(mask.sum()),'trueEnclosedVoxels':int(filled.sum()-mask.sum()),'missingNativeSurface':int(np.count_nonzero(mask&~(a[:,:,:,3]>0))),'maxColorTransferDistance':float(dist.max()),'medianColorTransferDistance':float(np.median(dist)),'bytes':a.nbytes,'ms':(time.monotonic()-started)*1000}
  receipts.append(row);print(row,flush=True)
  json.dump({'native':'Open3D CPU 0.19.0 direct pybind geometry API; SciPy binary_fill_holes; source native skinned W9 captured by Three.js','rows':receipts},open(target/'receipt.json','w'),indent=2)
