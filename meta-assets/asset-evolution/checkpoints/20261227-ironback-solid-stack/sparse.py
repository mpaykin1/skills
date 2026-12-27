import json,pathlib,sys,time,importlib.util,struct,zlib
import numpy as np
from scipy.ndimage import binary_fill_holes
from scipy.spatial import cKDTree
from pathlib import Path
so=next(Path('pydeps/open3d/cpu').glob('pybind*.so'));spec=importlib.util.spec_from_file_location('pybind',so);o=importlib.util.module_from_spec(spec);spec.loader.exec_module(o)
src=Path('source-geometry');capt=Path('out');base=json.load(open(capt/'receipt.json'));meta=json.load(open(src/'receipt.json'));target=Path('sparse-out');target.mkdir(exist_ok=True)
def get_source(k):
 positions=[];indices=[];off=0
 for j,m in enumerate(meta['entries'][k]['meshes']):
  p=np.fromfile(src/f'{k}-{j}.p',dtype='<f4').reshape(-1,3);i=np.fromfile(src/f'{k}-{j}.i',dtype='<u4').reshape(-1,3);positions.append(p);indices.append(i+off);off+=len(p)
 return np.concatenate(positions).astype('f8'),np.concatenate(indices).astype('i4')
def xyz(v):return np.stack(np.where(v)[::-1],axis=1)
receipts=[]
for k,m in enumerate(base['entries']):
 p,i=get_source(k);d=np.array(m['dims']);org=np.array(m['origin']);pitch=m['pitch']
 raw=np.fromfile(capt/f'{k}.rgba',dtype='u1').reshape(*d[::-1],4);colpos=xyz(raw[:,:,:,3]>0);cols=raw[colpos[:,2],colpos[:,1],colpos[:,0],:];tree=cKDTree(org+(colpos+.5)*pitch)
 mesh=o.geometry.TriangleMesh();mesh.vertices=o.utility.Vector3dVector(p);mesh.triangles=o.utility.Vector3iVector(i)
 for res in [768]:
  started=time.monotonic();mi=p.min(0);ma=p.max(0);pp=(ma-mi).max()/(res-8);dd=(np.ceil((ma-mi)/pp).astype(int)+8+3)//4*4;oo=mi-4*pp
  v=o.geometry.VoxelGrid.create_from_triangle_mesh_within_bounds(mesh,pp,oo,oo+dd*pp);occ=np.array([x.grid_index for x in v.get_voxels()],dtype=int);assert ((occ>=0)&(occ<dd)).all()
  mask=np.zeros(tuple(dd[::-1]),bool);mask[occ[:,2],occ[:,1],occ[:,0]]=True;filled=binary_fill_holes(mask);assert (filled[mask]).all()
  cd=dd//4;cz,cy,cx=cd[::-1];blocks=filled.reshape(cz,4,cy,4,cx,4).transpose(0,2,4,1,3,5).reshape(cz,cy,cx,64)
  bits=np.packbits(blocks,axis=-1,bitorder='little').view('<u4').reshape(cz,cy,cx,2)
  occupied=np.any(bits!=0,axis=-1);full=np.all(bits==0xffffffff,axis=-1);mixed=occupied&~full
  ids=np.zeros((cz,cy,cx),'<u4');ids[full]=1;ids[mixed]=np.arange(2,mixed.sum()+2,dtype='<u4')
  mm=bits[mixed].astype('<u4');dec=mm[ids[mixed]-2];assert np.array_equal(dec,bits[mixed])
  fine_coords=xyz(mask);coarse=fine_coords//4;local=fine_coords%4;known=ids[coarse[:,2],coarse[:,1],coarse[:,0]];bit=local[:,0]+4*local[:,1]+16*local[:,2];is_full=known==1;other=~is_full;vals=mm[known[other]-2,bit[other]//32];passed=(vals>>(bit[other]%32))&1;assert passed.all()
  # actual projection colors assigned at coarser cells, no new shape from color.
  cells=xyz(occupied);dist,nearest=tree.query(oo+(cells+.5)*(pp*4),workers=2);color=np.zeros((cz,cy,cx,4),np.uint8);color[cells[:,2],cells[:,1],cells[:,0]]=cols[nearest]
  stem=target/f'{k}-{res}';ids.tofile(stem.with_suffix('.ids'));mm.tofile(stem.with_suffix('.bits'));color.tofile(stem.with_suffix('.rgb'))
  compressed=[len(zlib.compress(x.tobytes(),9)) for x in (ids,mm,color)]
  row={'pose':k,'clip':m['clip'],'t':m['t'],'res':res,'dims':dd.tolist(),'coarseDims':cd.tolist(),'origin':oo.tolist(),'pitch':pp,'surfaceCount':int(mask.sum()),'insideCount':int(filled.sum()-mask.sum()),'mixedBricks':int(mixed.sum()),'fullBricks':int(full.sum()),'emptyBricks':int((~occupied).sum()),'missingNativeSurface':0,'rawBytes':ids.nbytes+mm.nbytes+color.nbytes,'deflateBytes':compressed,'ms':(time.monotonic()-started)*1000}
  print(row,flush=True);receipts.append(row);json.dump({'rows':receipts},open(target/'receipt.json','w'),indent=2)
