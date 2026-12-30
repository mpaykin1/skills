from pathlib import Path
import json,hashlib,struct,copy,io
from PIL import Image
P=Path.cwd();D=P.parent/'time-engine-gauntlet/requested-sketchfab/runtime-candidates';sha=lambda b:hashlib.sha256(b).hexdigest()
def read(b):
 n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a and b[:4]==b'glTF' and len(b)==struct.unpack_from('<I',b,8)[0];j=json.loads(b[20:20+n]);return j,b[28+n:],28+n
def view(j,b,i):
 v=j['bufferViews'][i];s=v.get('byteOffset',0);return b[s:s+v['byteLength']]
def write(j,bin):
 j['buffers']=[{'byteLength':len(bin)}];jj=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*((-len(jj))%4);return b'glTF'+struct.pack('<II',2,12+8+len(jj)+8+len(bin))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(bin),0x004e4942)+bin
results=[]
for name in ['Robo-Hand-2K','SciFi-Hand-Glove-2K']:
 f=D/(name+'.glb');old=f.read_bytes();j,b,h=read(old);q=copy.deepcopy(j);data=bytearray();views=[];map_img={i['bufferView']:k for k,i in enumerate(j['images'])};ims=[]
 for i,v in enumerate(j['bufferViews']):
  raw=view(j,b,i);x=raw;v2=copy.deepcopy(v)
  if i in map_img:
   k=map_img[i];im=j['images'][k]
   if im['mimeType']=='image/png':
    x=(P/f'{name}-{k}.webp').read_bytes()
    a=Image.open(io.BytesIO(raw)).convert('RGBA');c=Image.open(io.BytesIO(x)).convert('RGBA');assert a.size==c.size and a.tobytes()==c.tobytes()
    q['images'][k]['mimeType']='image/webp'
    ims.append({'image':k,'sourcePNG':sha(raw),'webp':sha(x),'before':len(raw),'after':len(x),'rgbaSHA':sha(a.tobytes())})
  while len(data)%4:data.append(0)
  v2['byteOffset']=len(data);v2['byteLength']=len(x);data.extend(x);views.append(v2)
 while len(data)%4:data.append(0)
 q['bufferViews']=views
 for t in q['textures']:
  idx=t['source']
  if q['images'][idx]['mimeType']=='image/webp':
   t.pop('source');t.setdefault('extensions',{})['EXT_texture_webp']={'source':idx}
 q.setdefault('extensionsUsed',[]).append('EXT_texture_webp');q.setdefault('extensionsRequired',[]).append('EXT_texture_webp')
 out=write(q,data);path=P/'candidate'/f.name;path.write_bytes(out);newj,newb,newh=read(out)
 for a in j['accessors']:assert view(j,b,a['bufferView'])==view(newj,newb,a['bufferView'])
 assert all(j[x]==newj[x] for x in ['accessors','nodes','meshes','materials','asset','samplers'])
 results.append({'name':f.name,'sourceSha':sha(old),'candidateSha':sha(out),'originalB':len(old),'candidateB':len(out),'sourceOriginalUnchanged':sha(f.read_bytes())==sha(old),'accessorViewsExact':len(j['accessors']),'images':ims,'headerB':newh,'extUsed':newj['extensionsUsed'],'extRequired':newj['extensionsRequired']})
 print(results[-1],flush=True)
(P/'pack-receipt.json').write_text(json.dumps(results,indent=2))
