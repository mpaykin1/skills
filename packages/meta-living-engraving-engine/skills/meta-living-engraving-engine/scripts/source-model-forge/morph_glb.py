"""CPU, deterministic, source-derived static mesh variants; refuses skinned/animated/unknown formats."""
import argparse, hashlib, json, struct
from pathlib import Path
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
RECIPES={
 'archivist-bastion':{'mid_x':.13,'upper_x':.11,'upper_z':.12,'mid_z':.08,'wire_material':(0.74,0.36,0.11)},
 'archivist-wanderer':{'mid_x':-.095,'upper_x':-.08,'upper_z':-.10,'mid_z':.045,'wire_material':(0.22,0.48,0.42)},
 'archivist-sentinel':{'mid_x':.045,'upper_x':.18,'upper_z':.045,'mid_z':-.07,'wire_material':(0.53,0.56,0.66)},
 'identity':{'mid_x':0.,'upper_x':0.,'upper_z':0.,'mid_z':0.,'wire_material':None},
}
TYPES={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
DT={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}
def parse(b):
 assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b))
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 d=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n)
 assert t==0x004e4942 and 28+n+m==len(b)
 return d,bytearray(b[28+n:])
def pack(d,b):
 j=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 b=bytes(b)+b'\0'*(-len(b)%4)
 return struct.pack('<4sII',b'glTF',2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
def array(d,b,k):
 a=d['accessors'][k];v=d['bufferViews'][a['bufferView']]; assert not a.get('sparse') and v['buffer']==0
 dt=np.dtype(DT[a['componentType']]);width=TYPES[a['type']]
 stride=v.get('byteStride',width*dt.itemsize);offset=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert offset+(a['count']-1)*stride+width*dt.itemsize<=len(b)
 return np.ndarray((a['count'],width),dtype=dt,buffer=b,offset=offset,strides=(stride,dt.itemsize))
def shape(y,c):
 # two compact smooth Gaussian bands, left/right symmetrical, vanish at feet and crown.
 def band(mu,w):
  z=(y-mu)/w;g=np.exp(-z*z)
  return g,-2*z/w*g
 # smooth mask to lock soles and head top exactly.
 def mask(x):
  q=np.clip(x,0,1);return q*q*(3-2*q),np.where((x>0)&(x<1),6*q*(1-q),0.)
 lo,ld=mask((y+.33)/.13);hi,hd=mask((.47-y)/.12);hd=-hd/.12;ld=ld/.13
 m=lo*hi;dm=ld*hi+lo*hd
 g,dg=band(-.045,.17);h,dh=band(.235,.12)
 a=c['mid_x']*g+c['upper_x']*h;bb=c['mid_z']*g+c['upper_z']*h
 return 1+m*a,1+m*bb,dm*a+m*(c['mid_x']*dg+c['upper_x']*dh),dm*bb+m*(c['mid_z']*dg+c['upper_z']*dh)
def run(src,out,name,expected):
 raw=src.read_bytes();assert H(raw)==expected,'source SHA mismatch'
 d,b=parse(raw);old=bytes(b);assert not d.get('skins') and not d.get('animations') and not d.get('extensionsUsed')
 assert len(d['buffers'])==1 and not d['buffers'][0].get('uri')
 assert all(not any(k in n for k in ('matrix','translation','rotation','scale','skin')) for n in d['nodes'])
 c=RECIPES[name];rows=[];seen=set();old_img=[]
 for im in d.get('images',[]):
  v=d['bufferViews'][im['bufferView']];i=v.get('byteOffset',0);old_img.append(H(b[i:i+v['byteLength']]))
 for mesh in d['meshes']:
  for prim in mesh['primitives']:
   assert prim.get('mode',4)==4 and not prim.get('targets')
   at=prim['attributes'];assert not any(k.startswith(('WEIGHTS','JOINTS')) for k in at)
   p=array(d,b,at['POSITION']);assert p.dtype==np.dtype('<f4') and at['POSITION'] not in seen;seen.add(at['POSITION'])
   orig=p.astype(np.float64);x,y,z=orig.T
   sx,sz,dx,dz=shape(y,c);assert np.min(sx*sz)>.65 and np.max(sx*sz)<1.5
   assert np.all(np.isfinite(orig))
   p[:,0]=x*sx;p[:,2]=z*sz
   # inverse-transpose of Jacobian, identical common deformation for body and cables.
   if 'NORMAL' in at and name!='identity':
    n=array(d,b,at['NORMAL']);nx,ny,nz=n.astype(np.float64).T
    nn=np.column_stack([nx/sx,ny-x*dx*nx/sx-z*dz*nz/sz,nz/sz]);nn/=np.linalg.norm(nn,axis=1)[:,None];n[:]=nn
   a=d['accessors'][at['POSITION']];a['min']=p.min(0).tolist();a['max']=p.max(0).tolist()
   ind=array(d,b,prim['indices']).reshape(-1,3);assert ind.max()<len(p)
   op=orig[ind];np_=p.astype(np.float64)[ind]
   olda=np.linalg.norm(np.cross(op[:,1]-op[:,0],op[:,2]-op[:,0]),axis=1)
   newa=np.linalg.norm(np.cross(np_[:,1]-np_[:,0],np_[:,2]-np_[:,0]),axis=1)
   good=olda>1e-12;ratio=newa[good]/olda[good]
   assert (newa[good]>1e-12).all() and ratio.min()>.45 and ratio.max()<1.8
   assert np.array_equal(p[y<=-.33],orig[y<=-.33]),'foot region modified'
   assert np.array_equal(p[:,1],orig[:,1])
   for key,k in at.items():
    if key not in ('POSITION','NORMAL'):assert np.array_equal(array(d,b,k),array(d,old,k))
   assert np.array_equal(array(d,b,prim['indices']),array(d,old,prim['indices']))
   rows.append({'triangles':len(ind),'vertices':len(p),'min_positive_area_ratio':float(ratio.min()),'max_positive_area_ratio':float(ratio.max()),'source_degenerate':int((~good).sum()),'new_degenerates':int(((newa<=1e-12)&good).sum()),'max_displacement':float(np.linalg.norm(p-orig,axis=1).max())})
 for im,h in zip(d.get('images',[]),old_img):
  v=d['bufferViews'][im['bufferView']];i=v.get('byteOffset',0);assert H(b[i:i+v['byteLength']])==h
 if c['wire_material']:
  for mat in d['materials']:
   if mat.get('name')=='Original cyborg copper':mat['pbrMetallicRoughness']['baseColorFactor']=[*c['wire_material'],1.]
 # no new vertices/triangles nor UV loss, source meshes and body motion unchanged (no rig in source).
 d.setdefault('extras',{})['sourceModelForge']={'sourceSHA256':expected,'recipe':name,'static_only':True,'deformation':'common smooth analytic body/cable warp','rig_status':'HOLD_TRANSFER_TO_CLAUDE'}
 result=pack(d,b);out.write_bytes(result)
 info={'source_sha256':expected,'output_sha256':H(result),'recipe':name,'source_bytes':len(raw),'output_bytes':len(result),'static_only':True,'texture_image_sha256':old_img,'primitives':rows,'triangles':sum(r['triangles'] for r in rows),'no_new_degenerate':True,'indices_uv_images_exact':True,'standing_foot_region_exact':True}
 out.with_suffix('.json').write_text(json.dumps(info,indent=2));return info
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('output',type=Path);ap.add_argument('--recipe',choices=RECIPES,required=True);ap.add_argument('--sha256',required=True);a=ap.parse_args();print(json.dumps(run(a.source,a.output,a.recipe,a.sha256),indent=2))
