import numpy as np,json,hashlib,zstandard as z
from pathlib import Path
P=Path('.');src=json.load(open('donors.json'));raw=bytearray();quant=[]
for v in src:
 for j,l in enumerate(v['levels']):
  d=Path('donors')/str(v['id']);p=np.fromfile(d/f'{j}-positions.bin','<f4').reshape(-1,3);n=np.fromfile(d/f'{j}-normals.bin','<f4').reshape(-1,3);uv=np.fromfile(d/f'{j}-uvs.bin','<f4').reshape(-1,2);c=np.fromfile(d/f'{j}-colors.bin','<f4').reshape(-1,3);idx=np.fromfile(d/f'{j}-indices.bin','<u4')
  assert all(np.all(np.isfinite(a))for a in [p,n,uv,c]) and idx.max()<len(p) and abs(p).max()<8 and abs(uv).max()<8 and c.min()>=0 and c.max()<=1
  q=np.zeros((len(p),20),dtype='u1');pq=np.rint(p*4096).astype('<i2');nq=np.clip(np.rint(n*127),-127,127).astype('i1');u=np.rint(uv*4096).astype('<i2');co=np.rint(c*65535).astype('<u2');q[:,0:6]=pq.view('u1').reshape(-1,6);q[:,6:9]=nq.view('u1').reshape(-1,3);q[:,10:14]=u.view('u1').reshape(-1,4);q[:,14:20]=co.view('u1').reshape(-1,6)
  l['vertexOffset']=len(raw);raw.extend(q.tobytes());l['indexOffset']=len(raw);raw.extend(idx.astype('<u2').tobytes());a=nq.astype(float)/127;sn=n.astype(float)/np.maximum(1e-20,np.linalg.norm(n,axis=1)[:,None]);aa=a/np.maximum(1e-20,np.linalg.norm(a,axis=1)[:,None]);angle=np.degrees(np.arccos(np.clip((sn*aa).sum(1),-1,1)));quant.append({'id':v['id'],'lod':j,'posMax':float(abs(p-pq/4096).max()),'uvMax':float(abs(uv-u/4096).max()),'colorMax':float(abs(c-co/65535).max()),'normalMaxDeg':float(angle.max()),'zeroNormals':int(np.count_nonzero(np.linalg.norm(n,axis=1)<1e-8))})
(P/'rubble-geometry.bin').write_bytes(raw);(P/'rubble-geometry.json').write_text(json.dumps({'variants':src,'rawBytes':len(raw),'quant':quant},indent=2))
def srgb_to_linear(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def linear_to_srgb(x):return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,0)**(1/2.4)-.055)
for resolution in [128,256]:
 layers=[];rec=[]
 for v in src:
  d=Path('donors')/str(v['id']);a=np.fromfile(d/'albedo.rgba','u1').reshape(512,512,4);n=np.fromfile(d/'normal.rgba','u1').reshape(512,512,4);assert np.all(a[:,:,3]==255)and np.all(n[:,:,3]==255)
  factor=512//resolution;x=srgb_to_linear(a[:,:,:3].astype(float)/255).reshape(resolution,factor,resolution,factor,3).mean((1,3));a2=np.rint(np.clip(linear_to_srgb(x),0,1)*255).astype('u1');y=(n[:,:,:3].astype(float)/127.5-1).reshape(resolution,factor,resolution,factor,3).mean((1,3));y/=np.maximum(np.linalg.norm(y,axis=2)[:,:,None],1e-20);n2=np.rint(np.clip((y+1)*127.5,0,255)).astype('u1')
  rec.append({'id':v['id'],'albedoSHA':hashlib.sha256(a2.tobytes()).hexdigest(),'normalSHA':hashlib.sha256(n2.tobytes()).hexdigest(),'resolution':resolution,'colorSourceSHA':v['maps']['albedo']['sha'],'normalSourceSHA':v['maps']['normal']['sha']});layers.append([a2,n2])
 pack=b''.join(a.tobytes()for a,n in layers)+b''.join(n.tobytes()for a,n in layers);p=P/f'maps-{resolution}.bin';p.write_bytes(pack);(P/f'maps-{resolution}.json').write_text(json.dumps({'resolution':resolution,'layers':len(layers),'rawBytes':len(pack),'sha':hashlib.sha256(pack).hexdigest(),'source':rec},indent=2));print('maps',resolution,len(pack),len(z.ZstdCompressor(level=15).compress(pack)))
print('geometry bytes',len(raw),'max quant',max(a['posMax'] for a in quant),'normal',max(a['normalMaxDeg'] for a in quant),'zero normals',sum(a['zeroNormals'] for a in quant))
