"""Convert native Blood material samples to web PBR images and create isolated authorized source variation."""
import hashlib,io,json,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image
def sha(b):return hashlib.sha256(b).hexdigest()
def read_raw(p):
 b=p.read_bytes();w,h,sx,sy=struct.unpack_from('<IIff',b)
 if len(b)!=16+w*h*40 or min(w,h)<2 or max(w,h)>4096 or not sx>0 or not sy>0:raise ValueError('invalid physical map')
 a=np.frombuffer(b[16:],dtype='<f4').reshape(h,w,10)
 if not np.isfinite(a).all() or np.any(a[:,:,[0,1,2,4,5,6,7,9]]<0) or np.any(a[:,:,[0,1,2,4,5,6,7,9]]>1): raise ValueError('invalid material samples')
 return a,sx,sy
def s_rgb(x): return np.where(x<=.0031308,12.92*x,1.055*np.power(np.clip(x,0,1),1/2.4)-.055)
def u8(x):return np.clip(np.rint(x*255),0,255).astype(np.uint8)
def encode(image):
 f=io.BytesIO();image.save(f,format='PNG',optimize=True);return f.getvalue()
def parse_glb(b):
 m,ver,total,n,t=struct.unpack_from('<4sIIII',b)
 if (m,ver,total,t)!=(b'glTF',2,len(b),0x4e4f534a):raise ValueError('invalid glb')
 d=json.loads(b[20:20+n]);n2,t2=struct.unpack_from('<II',b,20+n)
 if t2!=0x004e4942 or n2+28+n!=len(b):raise ValueError('one BIN required')
 return d,bytearray(b[28+n:])
def pack(d,b):
 d['buffers'][0]['byteLength']=len(b)
 j=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4)
 b+=b'\0'*(-len(b)%4)
 return struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(b),len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
def swatches(rawdir,out):
 out.mkdir(exist_ok=True,parents=True); summary={}
 for path in sorted(rawdir.glob('*.bin')):
  if 'repeat' in path.stem:continue
  a,sx,sy=read_raw(path);h,w,_=a.shape
  z=a[:,:,3];dx=(np.roll(z,-1,1)-np.roll(z,1,1))/(2*sx/w);dy=(np.roll(z,-1,0)-np.roll(z,1,0))/(2*sy/h)
  # Raw row order follows Blood's positive v. Convert to glTF image row order.
  normal=np.stack([-dx,-dy,np.ones_like(z)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
  maps={'basecolor':Image.fromarray(u8(s_rgb(a[:,:,:3]))),'orm':Image.fromarray(u8(a[:,:,[6,4,5]])),
        'normal':Image.fromarray(u8(normal*.5+.5)),
        'height16':Image.fromarray(np.rint(np.clip(z/np.maximum(z.max(),1e-6),0,1)*65535).astype(np.uint16))}
  for key,im in maps.items():im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/(path.stem+'-'+key+'.png'),optimize=True)
  summary[path.stem]={'sample_sha256':sha(path.read_bytes()),'tile_m':[sx,sy],'dimensions':[w,h],'height_range_m':[float(z.min()),float(z.max())],'height16_scale_m':float(max(z.max(),1e-6)),'roughness_range':[float(a[:,:,4].min()),float(a[:,:,4].max())],'metallic_range':[float(a[:,:,5].min()),float(a[:,:,5].max())],'files':{key:sha((out/(path.stem+'-'+key+'.png')).read_bytes()) for key in maps}}
 return summary
def metal_subset(data):
 d,b=parse_glb(data);p=d['meshes'][0]['primitives'];assert len(p)==4 and p[0]['material']==0
 omitted=sum(d['accessors'][x['indices']]['count']//3 for x in p[1:])
 d['meshes'][0]['primitives']=[p[0]];d['materials']=[d['materials'][0]]
 for key in ['extensionsRequired','extensionsUsed']:d.pop(key,None)
 return pack(d,b),omitted
def candidate_with_roughness(source,tile):
 d,b=parse_glb(source)
 p=d['meshes'][0]['primitives']; assert len(p)==4 and p[0]['material']==0
 # ONLY original metal atlas roughness (G). Dark iron regions get selective micro-roughness variation.
 m=d['materials'][0]; idx=d['textures'][m['pbrMetallicRoughness']['metallicRoughnessTexture']['index']]['source']
 vindex=d['images'][idx]['bufferView']; v=d['bufferViews'][vindex]
 off=v.get('byteOffset',0); n=v['byteLength']; old=Image.open(io.BytesIO(bytes(b[off:off+n]))).convert('RGB'); a=np.array(old)
 ci=d['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];cv=d['bufferViews'][d['images'][ci]['bufferView']]
 c=np.array(Image.open(io.BytesIO(bytes(b[cv.get('byteOffset',0):cv.get('byteOffset',0)+cv['byteLength']]))).convert('RGB'))
 if tile.shape!=(256,256) or not np.isfinite(tile).all() or tile.min()<0 or tile.max()>1:raise ValueError("invalid roughness tile")
 y,x=np.indices(a.shape[:2]);mod=tile[255-(y%256),x%256];med=float(mod.mean())
 # Apply a zero-centred roughness offset in dark oxidized iron, not copper/brass highlights or flame.
 mask=np.clip((120-c.max(axis=2).astype(float))/70,0,1)*np.clip((a[:,:,1].astype(float)-115)/80,0,1)
 delta=(mod-med)*1.6*mask*255
 result=a.copy();result[:,:,1]=np.clip(np.rint(a[:,:,1].astype(float)+delta),0,255).astype(np.uint8)
 assert np.array_equal(result[:,:,[0,2]],a[:,:,[0,2]])
 changed=int(np.count_nonzero(result[:,:,1]!=a[:,:,1]))
 if changed==0:raise ValueError('no actual improvement candidate')
 # Replace only the target PNG bufferView, adjust later offsets; preserve remaining BIN byte ranges.
 new=encode(Image.fromarray(result));align=(-len(new))%4;oldpad=(-n)%4
 b2=b[:off]+new+b'\0'*align+b[off+n+oldpad:];shift=len(new)+align-n-oldpad
 for i,w in enumerate(d['bufferViews']):
  if i==vindex:w['byteLength']=len(new)
  elif w.get('byteOffset',0)>=off+n+oldpad:w['byteOffset']+=shift
  elif w.get('byteOffset',0)+w['byteLength']>off:raise ValueError('overlapping bufferView')
 # byte-exact all untouched bufferViews
 origd,origb=parse_glb(source)
 for i,(u,w) in enumerate(zip(origd['bufferViews'],d['bufferViews'])):
  if i==vindex:continue
  assert origb[u.get('byteOffset',0):u.get('byteOffset',0)+u['byteLength']]==b2[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']]
 for k in ['meshes','nodes','materials','accessors','scenes','textures','images']:assert d[k]==origd[k]
 return pack(d,b2),{'changed_roughness_texels':changed,'total_texels':int(a[:,:,1].size),'max_roughness_delta_8bit':int(np.max(np.abs(result[:,:,1].astype(int)-a[:,:,1].astype(int)))),'all_geometry_and_other_maps_byte_exact':True,'old_roughness_png_bytes':n,'new_roughness_png_bytes':len(new),'source_sha256':sha(source)}
def candidate(source,raw):
 recipe,_,_=read_raw(raw)
 return candidate_with_roughness(source,recipe[:,:,4])

if __name__=='__main__':
 source,rawdir,out=map(Path,sys.argv[1:]);out.mkdir(exist_ok=True,parents=True);data=source.read_bytes()
 receipt={'recipes':swatches(rawdir,out/'maps')}
 cand,detail=candidate(data,rawdir/'cast_iron_painted.bin')
 (out/'Foundry109-Roughness-Candidate.glb').write_bytes(cand)
 ref,om=metal_subset(data);new,om2=metal_subset(cand);assert om==om2
 (out/'metal-reference.glb').write_bytes(ref);(out/'metal-candidate.glb').write_bytes(new)
 receipt['candidate']={**detail,'candidate_sha256':sha(cand),'original_bytes':len(data),'candidate_bytes':len(cand),'opaque_diagnostic_excluded_triangles':om,'opaque_only':True,'full_candidate_glass_and_flame_preserved':True}
 (out/'bake-receipt.json').write_text(json.dumps(receipt,indent=2))
