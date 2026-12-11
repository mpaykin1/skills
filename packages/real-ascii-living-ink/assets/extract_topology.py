from pathlib import Path
import json,base64,struct
p=Path(__file__).resolve().parent
src=json.loads((p/'mourner.mesh.json').read_text(encoding='utf-8'));out=[]
dims=[(100,112,0),(56,88,0),(30,88,0)]+[(60,40,1),(26,24,1)]+[(14,10,1)]*4+[(60,40,1),(26,24,1)]+[(14,10,1)]*4+[(46,18,2)]*5
for m,(h,w,style) in zip(src['parts'],dims):
 idx=list(x[0] for x in struct.iter_unpack('<H',base64.b64decode(m['indices'])));exc=[]
 for i in range(h):
  for j in range(w):
   a=i*(w+(style==2))+j;b=(a+1 if style==2 else i*w+(j+1)%w)
   c,d0=(a,a+w) if style==0 else (a,b)
   f=[a,a+w,b+w,b] if style==0 else [a,b,b+w+(style==2),a+w+(style==2)]
   k=i*w+j;expected=[f[0],f[1],f[2],f[0],f[2],f[3]];actual=idx[k*6:k*6+6]
   if actual!=expected:exc.append([k,actual])
 out.append(dict(vertices=m['vertices'],triangles=m['triangles'],quads=h*w,exceptions=exc,caps=idx[h*w*6:]))
print('EXCEPTIONS',sum(len(x['exceptions']) for x in out),'CAP_INDICES',sum(len(x['caps']) for x in out))
(p/'mourner.topology.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
print('TOPO_BYTES',(p/'mourner.topology.json').stat().st_size)
