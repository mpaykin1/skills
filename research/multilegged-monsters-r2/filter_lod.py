from pathlib import Path
import ctypes as C,struct,json,hashlib,numpy as np
P=Path.cwd();lib=C.CDLL(str(P/'codec/libmeshopt.so'));sz=C.c_size_t;ptr=C.c_void_p
def fn(n,args,rest):f=getattr(lib,n);f.argtypes=args;f.restype=rest;return f
vb=fn('meshopt_encodeVertexBufferBound',[sz,sz],sz)
ve=fn('meshopt_encodeVertexBuffer',[ptr,sz,ptr,sz,sz],sz)
vd=fn('meshopt_decodeVertexBuffer',[ptr,sz,sz,ptr,sz],C.c_int)
ef=fn('meshopt_encodeFilterExp',[ptr,sz,sz,C.c_int,ptr],None)
df=fn('meshopt_decodeFilterExp',[ptr,sz,sz],None)
orig=(P/'lod50.glb').read_bytes();n=struct.unpack_from('<I',orig,12)[0];j=json.loads(orig[20:20+n]);b=orig[28+n:];out=bytearray();r=[]
for i,v in enumerate(j['bufferViews']):
 e=v.get('extensions',{}).get('EXT_meshopt_compression')
 if not e:
  data=b[v['byteOffset']:v['byteOffset']+v['byteLength']];out.extend(b'\0'*((-len(out))%4));v['byteOffset']=len(out);out.extend(data);continue
 data=b[e['byteOffset']:e['byteOffset']+e['byteLength']];old=data
 if i in [1,3]:
  count=e['count'];stride=e['byteStride'];dec=C.create_string_buffer(count*stride);assert vd(dec,count,stride,data,len(data))==0;raw=dec.raw
  best=(len(data),data,'NONE',None)
  for bits in [15,17,20,22,23,24]:
   target=C.create_string_buffer(len(raw));ef(target,count,stride,bits,raw);pre=target.raw;df(target,count,stride)
   if target.raw!=raw:continue
   bound=vb(count,stride);buf=C.create_string_buffer(bound);size=ve(buf,bound,pre,count,stride);enc=buf.raw[:size];back=C.create_string_buffer(len(raw));assert vd(back,count,stride,enc,size)==0;df(back,count,stride);assert back.raw==raw
   if len(enc)<best[0]:best=(len(enc),enc,'EXPONENTIAL',bits)
  _,data,field,bits=best;e['filter']=field;r.append({'view':i,'old':len(old),'new':len(data),'filter':field,'bits':bits,'exact':True})
 out.extend(b'\0'*((-len(out))%4));e['byteOffset']=len(out);e['byteLength']=len(data);out.extend(data)
j['buffers'][0]['byteLength']=len(out);jj=json.dumps(j,separators=(',',':')).encode();jj+=b' '*((-len(jj))%4);out.extend(b'\0'*((-len(out))%4));g=struct.pack('<4sII',b'glTF',2,28+len(jj)+len(out))+struct.pack('<I4s',len(jj),b'JSON')+jj+struct.pack('<I4s',len(out),b'BIN\0')+out
(P/'lod50-filter.glb').write_bytes(g);receipt={'originalBytes':len(orig),'optimizedBytes':len(g),'sha':hashlib.sha256(g).hexdigest(),'fields':r};(P/'filter-receipt.json').write_text(json.dumps(receipt,indent=2));print(receipt)
