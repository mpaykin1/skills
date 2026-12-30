from pathlib import Path
import numpy as np,ctypes as C,struct,json,hashlib,math
P=Path.cwd();src=P.parent/'time-bridge-r14-geodesic/candidate';dst=P/'candidate';lib=C.CDLL(str(P/'quant.so'));f=lib.quantgrid;f.argtypes=[C.c_void_p,C.c_void_p,C.c_size_t,C.c_float,C.c_int]
sha=lambda b:hashlib.sha256(b).hexdigest()
rows=[]
for p in sorted(src.glob('*.glb')):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=bytearray(b[28+n:]);reports=[];seen=set()
 for m in j['meshes']:
  for z in m['primitives']:
   for k,i in z['attributes'].items():
    if i in seen:continue
    seen.add(i);a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];s=v['byteOffset'];l=v['byteLength'];assert a['componentType']==5126 and a.get('byteOffset',0)==0
    old=np.frombuffer(raw,dtype='<f4',count=l//4,offset=s).copy();assert np.isfinite(old).all()
    extent=32. if k=='POSITION' else 2. if k=='TEXCOORD_0' else 1. 
    bits=17 if k=='POSITION' else 16 if k=='TEXCOORD_0' else 15
    assert np.abs(old).max()<=extent
    out=np.empty_like(old);f(out.ctypes.data,old.ctypes.data,len(old),extent,bits)
    if k=='TANGENT':out[3::4]=old[3::4]
    if k=='NORMAL' or k=='TANGENT':
     sz=3 if k=='NORMAL' else 4
     a0=old.reshape(-1,sz)[:,:3];a1=out.reshape(-1,sz)[:,:3];den=np.linalg.norm(a0,axis=1)*np.linalg.norm(a1,axis=1);cos=np.sum(a1*a0,axis=1)/np.maximum(den,1e-20);ang=np.degrees(np.arccos(np.clip(cos,-1,1)));assert np.isfinite(ang).all()
    else:ang=np.zeros(1)
    err=float(np.max(np.abs(out-old)));assert err <= extent/(2**(bits-1))+.0000002
    raw[s:s+l]=out.tobytes()
    a2=out.reshape(a['count'],-1)
    if 'min' in a:a['min']=a2.min(0).tolist()
    if 'max' in a:a['max']=a2.max(0).tolist()
    reports.append({'accessor':i,'role':k,'count':a['count'],'bits':bits,'max_abs':err,'max_angle_deg':float(ang.max()),'rms':float(np.sqrt(np.mean((out-old)**2)))})
 # Every untouched primitive index/view and every image remains byte-exact.
 original=b[28+n:]
 for z in [z for m in j['meshes'] for z in m['primitives']]:
  a=j['accessors'][z['indices']];v=j['bufferViews'][a['bufferView']];s=v['byteOffset'];l=v['byteLength'];assert raw[s:s+l]==original[s:s+l]
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];s=v['byteOffset'];l=v['byteLength'];assert raw[s:s+l]==original[s:s+l]
 jj=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*((-len(jj))%4);bb=b'glTF'+struct.pack('<II',2,12+8+len(jj)+8+len(raw))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(raw),0x004e4942)+raw
 (dst/p.name).write_bytes(bb);rows.append({'source':p.name,'beforeSHA':sha(b),'afterSHA':sha(bb),'beforeBytes':len(b),'afterBytes':len(bb),'reports':reports,'imageIndexExact':True})
 print(p.name,'max pos',max(r['max_abs']for r in reports if r['role']=='POSITION'),'maxUV',max(r['max_abs']for r in reports if r['role']=='TEXCOORD_0'),'native max direction degrees',max(r['max_angle_deg']for r in reports),flush=True)
(P/'quant-receipt.json').write_text(json.dumps(rows,indent=2))
