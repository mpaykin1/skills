import numpy as np, pathlib, json, struct, hashlib, sys
root=pathlib.Path(__file__).parent
src=root/'source/Work/Luna.raw'
for mode in ('exact','q'):
 out=root/mode;out.mkdir(exist_ok=True);parts=[]
 with src.open('rb') as f:
  magic,n=struct.unpack('<4sI',f.read(8));assert magic==b'LOM1'
  for i in range(n):
   name,nv,nt,layer,*pivot=struct.unpack('<48sIIIfff',f.read(72)); name=name.rstrip(b'\0').decode()
   v=np.fromfile(f,'<f4',nv*18).reshape(-1,18);ix=np.fromfile(f,'<u4',nt*3)
   assert len(ix)==nt*3 and ix.max()<nv and np.isfinite(v).all()
   p=v[:,:3]-np.array(pivot,dtype='f4')
   # Native authored position, normal, dye color. Rigid pivot unchanged.
   p=p[:,[0,2,1]];p[:,2]*=-1
   normal=v[:,[3,5,4]].copy();normal[:,2]*=-1
   pigment=v[:,14:17].clip(0,1)
   pigment=np.where(pigment<=.04045,pigment/12.92,((pigment+.055)/1.055)**2.4).astype('f4')
   a=np.column_stack((p,normal,pigment)).astype('<f4')
   original=a.copy()
   if mode=='q':
    a[:,:3]=np.rint(a[:,:3]*131072)/131072
    a[:,3:6]=np.rint(a[:,3:6]*16384)/16384
    a[:,6:9]=np.rint(a[:,6:9]*4096)/4096
   (out/f'{i}.v').write_bytes(a.tobytes());(out/f'{i}.i').write_bytes(ix.tobytes())
   parts.append(dict(name=name,layer=layer,vertices=nv,triangles=nt,pivot=[pivot[0],pivot[2],-pivot[1]],maxAbsDelta=np.max(np.abs(a-original),axis=0).tolist(),vertexSha256=hashlib.sha256(a.tobytes()).hexdigest(),indexSha256=hashlib.sha256(ix.tobytes()).hexdigest()))
 (out/'parts.json').write_text(json.dumps(parts,indent=2))
 print(mode,sum(x['vertices'] for x in parts),sum(x['triangles'] for x in parts))
