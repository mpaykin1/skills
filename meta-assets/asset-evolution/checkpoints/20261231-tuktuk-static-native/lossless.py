"""Lossless deduplicated EXT_meshopt GLB; native v0.18 codec and exact decode equality."""
import ctypes as C,struct,json,hashlib,pathlib,numpy as np,sys
P=pathlib.Path(__file__).resolve().parent
lib=C.CDLL(str(P/'meshopt/libmeshopt.so'))
def fn(n,args,rest):
 f=getattr(lib,n);f.argtypes=args;f.restype=rest;return f
sz=C.c_size_t;ptr=C.c_void_p
vb=fn('meshopt_encodeVertexBufferBound',[sz,sz],sz)
ve=fn('meshopt_encodeVertexBuffer',[ptr,sz,ptr,sz,sz],sz)
vd=fn('meshopt_decodeVertexBuffer',[ptr,sz,sz,ptr,sz],C.c_int)
ib=fn('meshopt_encodeIndexSequenceBound',[sz,sz],sz)
ie=fn('meshopt_encodeIndexSequence',[ptr,sz,ptr,sz],sz)
idd=fn('meshopt_decodeIndexSequence',[ptr,sz,sz,ptr,sz],C.c_int)
def sha(d):return hashlib.sha256(d).hexdigest()
def read(p):
 d=p.read_bytes();n=struct.unpack_from('<I',d,12)[0];return json.loads(d[20:20+n]),d[28+n:],d
def write(p,j,b):
 a=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();a+=b' '*((-len(a))%4);b+=b'\0'*((-len(b))%4);p.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(a)+8+len(b))+struct.pack('<I4s',len(a),b'JSON')+a+struct.pack('<I4s',len(b),b'BIN\0')+b)
def pack(p,output,original):
 j,b,orig=read(p);images={i['bufferView'] for i in j['images']};views=j['bufferViews'];ref={}
 for a in j['accessors']:ref.setdefault(a['bufferView'],[]).append(a)
 new=[];data=bytearray();fallback=0;remap={};seen={};receipt=[]
 for i,v in enumerate(views):
  raw=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
  if i in images and original is not None:raw=original
  # exact dedup including target and stride
  key=(sha(raw),v.get('target'),v.get('byteStride'),i in images)
  if key in seen:remap[i]=seen[key];continue
  k=len(new);remap[i]=k;seen[key]=k
  v2=dict(v);v2['byteLength']=len(raw);data.extend(b'\0'*((-len(data))%4));off=len(data)
  ac=ref.get(i,[]);enc=None;mode=None;stride=None;cnt=None
  if ac:
   a=ac[0]
   # All contiguous same-stride ranges within a view can be encoded verbatim as one stream.
   if v.get('target')==34963 and all(x['componentType']==a['componentType'] for x in ac):
    stride={5123:2,5125:4}.get(a['componentType'],0)
   elif v.get('byteStride'):stride=v['byteStride']
   elif len(ac)==1:stride=len(raw)//a['count']
   else:stride=0
   cnt=len(raw)//stride if stride else 0
   if cnt>0 and len(raw)==cnt*stride:
    if v.get('target')==34963 and stride in (2,4):
     arr=np.frombuffer(raw,dtype='<u2' if stride==2 else '<u4').astype('<u4');bound=ib(cnt,int(arr.max())+1);buf=C.create_string_buffer(bound);n=ie(buf,bound,arr.ctypes.data,cnt)
     if n:
      enc=buf.raw[:n];decoded=C.create_string_buffer(len(raw));assert idd(decoded,cnt,stride,enc,len(enc))==0 and decoded.raw==raw;mode='INDICES'
    elif stride%4==0 and 4<=stride<=256:
     bound=vb(cnt,stride);buf=C.create_string_buffer(bound);n=ve(buf,bound,raw,cnt,stride)
     if n:
      enc=buf.raw[:n];decoded=C.create_string_buffer(len(raw));assert vd(decoded,cnt,stride,enc,len(enc))==0 and decoded.raw==raw;mode='ATTRIBUTES'
  if enc is not None and len(enc)+16<len(raw):
   fallback=(fallback+3)//4*4
   v2.update(buffer=1,byteOffset=fallback)
   v2['extensions']={'EXT_meshopt_compression':{'buffer':0,'byteOffset':off,'byteLength':len(enc),'byteStride':stride,'count':cnt,'mode':mode,'filter':'NONE'}}
   fallback+=len(raw);data.extend(enc)
   receipt.append({'view':i,'kind':mode,'raw':len(raw),'encoded':len(enc),'sha':sha(raw)})
  else:
   v2.update(buffer=0,byteOffset=off);data.extend(raw)
  new.append(v2)
 for a in j['accessors']:a['bufferView']=remap[a['bufferView']]
 for a in j['images']:a['bufferView']=remap[a['bufferView']]
 j['bufferViews']=new;j['buffers']=[{'byteLength':len(data)},{'byteLength':(fallback+3)//4*4,'extensions':{'EXT_meshopt_compression':{'fallback':True}}}]
 j['extensionsUsed']=list(dict.fromkeys(j.get('extensionsUsed',[])+['EXT_meshopt_compression']));j['extensionsRequired']=list(dict.fromkeys(j.get('extensionsRequired',[])+['EXT_meshopt_compression']))
 write(output,j,bytes(data));return {'originalBytes':len(orig),'outputBytes':output.stat().st_size,'outputSha':sha(output.read_bytes()),'sourceTextureSha':sha(original) if original is not None else None,'dedupViews':len(views)-len(new),'encodedViews':len(receipt),'exactVerifiedBytes':sum(x['raw'] for x in receipt),'views':receipt}
if __name__=='__main__':
 out={}
 for name in ['IndianHouse','IndianShop','TukTuk']:
  p=P/(name+'.glb');dest=P/(name+'-Lossless.glb');out[name]=pack(p,dest,None)
 (P/'lossless-receipt.json').write_text(json.dumps(out,indent=2));print({n:{k:v for k,v in r.items() if k!='views'} for n,r in out.items()})
