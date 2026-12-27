import json,pathlib,sys,time,importlib.util,zlib,hashlib
import numpy as np
from scipy.ndimage import binary_fill_holes
from scipy.spatial import cKDTree
from pathlib import Path
from PIL import Image
so=next(Path('pydeps/open3d/cpu').glob('pybind*.so'));spec=importlib.util.spec_from_file_location('pybind',so);o=importlib.util.module_from_spec(spec);spec.loader.exec_module(o)
src=Path('timeline-geometry');capt=Path('../sprite-test/timeline-out');base=json.load(open(capt/'receipt.json'));target=Path('timeline-native');target.mkdir(exist_ok=True)
def get_source(k,read_indices=True):
 positions=[];indices=[];off=0
 for j in range(6):
  p=np.fromfile(src/f'{k}-{j}.p',dtype='<f4').reshape(-1,3);positions.append(p)
  if read_indices:
   i=np.fromfile(src/f'{j}.i',dtype='<u4').reshape(-1,3);indices.append(i+off)
  off+=len(p)
 return np.concatenate(positions).astype('f8'),np.concatenate(indices).astype('i4') if read_indices else None
def posready(k):
 while not all((src/f'{k}-{j}.p').exists() for j in range(6)):time.sleep(.2)
 time.sleep(.05)
def xyz(v):return np.stack(np.where(v)[::-1],axis=1)
def colors_from_atlas(k,m):
 im=np.asarray(Image.open(capt/f'{k}.png').convert('RGBA'));res=m['res'];parts=[];colors=[]
 for i in range(m['count']):
  a=im[(i//6)*res:(i//6+1)*res,(i%6)*res:(i%6+1)*res]
  yy,xx=np.where(a[:,:,3]>0);parts.append(np.stack((m['mid'][0]+((xx+.5)/res-.5)*m['width'],np.full(len(xx),m['bottom']+(i+.5)*m['dy']),m['mid'][2]+((yy+.5)/res-.5)*m['width']),axis=1));colors.append(a[yy,xx])
 return cKDTree(np.concatenate(parts)),np.concatenate(colors)
def writefile(k,kind,data):
 d=zlib.compress(data.tobytes(),9);p=target/f'{k}-{kind}.deflate';p.write_bytes(d);return len(d)
receipts=[];srcpos={};source_lookup={}
for k,m in enumerate(base['entries']):
 posready(k);p,i=get_source(k)
 baseclip=m['clip'].replace('RootMotion','InPlace');sourceKey=(baseclip,round(m['t'],6))
 if m['clip'].endswith('RootMotion') and sourceKey in source_lookup:
  master=source_lookup[sourceKey];p0,_=get_source(master,False);delta=p-p0;move=np.mean(delta,axis=0);maxerr=float(np.max(np.abs(delta-move)))
  if maxerr<1e-4:
   receipts.append({'index':k,'clip':m['clip'],'t':m['t'],'ref':master,'translation':move.tolist(),'maxPositionError':maxerr,'nativeSurfaceCompleteInherited':True});print(k,'translation',maxerr,flush=True);json.dump({'rows':receipts},open(target/'receipt.json','w'),indent=2);continue
 source_lookup[sourceKey]=k
 started=time.monotonic();res=384
 mi=p.min(0);ma=p.max(0);pp=(ma-mi).max()/(res-8);dd=(np.ceil((ma-mi)/pp).astype(int)+8+3)//4*4;oo=mi-4*pp
 mesh=o.geometry.TriangleMesh();mesh.vertices=o.utility.Vector3dVector(p);mesh.triangles=o.utility.Vector3iVector(i)
 v=o.geometry.VoxelGrid.create_from_triangle_mesh_within_bounds(mesh,pp,oo,oo+dd*pp);occ=np.array([x.grid_index for x in v.get_voxels()],dtype=int);assert ((occ>=0)&(occ<dd)).all()
 mask=np.zeros(tuple(dd[::-1]),bool);mask[occ[:,2],occ[:,1],occ[:,0]]=True;filled=binary_fill_holes(mask);assert (filled[mask]).all()
 cd=dd//4;cz,cy,cx=cd[::-1];blocks=filled.reshape(cz,4,cy,4,cx,4).transpose(0,2,4,1,3,5).reshape(cz,cy,cx,64)
 bits=np.packbits(blocks,axis=-1,bitorder='little').view('<u4').reshape(cz,cy,cx,2);occupied=np.any(bits!=0,axis=-1);full=np.all(bits==0xffffffff,axis=-1);mixed=occupied&~full
 ids=np.zeros((cz,cy,cx),'<u4');ids[full]=1;ids[mixed]=np.arange(2,mixed.sum()+2,dtype='<u4');mm=bits[mixed].astype('<u4');fine_coords=xyz(mask);coarse=fine_coords//4;local=fine_coords%4;known=ids[coarse[:,2],coarse[:,1],coarse[:,0]];bit=local[:,0]+4*local[:,1]+16*local[:,2];other=known!=1;assert (((mm[known[other]-2,bit[other]//32]>>(bit[other]%32))&1)==1).all()
 tree,cols=colors_from_atlas(k,m);cells=xyz(occupied);dist,nearest=tree.query(oo+(cells+.5)*(pp*4),workers=2);color=np.zeros((cz,cy,cx,4),np.uint8);color[cells[:,2],cells[:,1],cells[:,0]]=cols[nearest];color[cells[:,2],cells[:,1],cells[:,0],3]=255
 sizes=[writefile(k,name,array) for name,array in [('ids',ids),('bits',mm),('rgb',color)]]
 row={'index':k,'clip':m['clip'],'t':m['t'],'res':res,'dims':dd.tolist(),'coarseDims':cd.tolist(),'origin':oo.tolist(),'pitch':pp,'surfaceCount':int(mask.sum()),'insideCount':int(filled.sum()-mask.sum()),'mixedBricks':int(mixed.sum()),'fullBricks':int(full.sum()),'missingNativeSurface':0,'rawBytes':ids.nbytes+mm.nbytes+color.nbytes,'deflateBytes':sizes,'ms':(time.monotonic()-started)*1000}
 print(k,m['clip'],sizes,flush=True);receipts.append(row);json.dump({'rows':receipts},open(target/'receipt.json','w'),indent=2)
