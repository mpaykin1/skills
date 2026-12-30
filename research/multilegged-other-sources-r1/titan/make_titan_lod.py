import ctypes as C,numpy as np,pathlib,struct,json,hashlib,sys
P=pathlib.Path.cwd();src=next((P/'source').glob('dark*'));source=src.read_bytes();n0=struct.unpack_from('<I',source,12)[0];j=json.loads(source[20:20+n0]);bn=source[28+n0:]
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];dim={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bn,dtype=typ,count=a['count']*dim,offset=off).reshape(-1,dim)
p,N,uv,f=map(arr,range(4));f=np.ascontiguousarray(f.ravel(),dtype=np.uint32);a=np.ascontiguousarray(np.column_stack([N,uv]),dtype=np.float32);weights=np.array([.18,.18,.18,.7,.7],dtype=np.float32)
x,y,z=p.T;X=np.abs(x)
# Lock source feet, region cut surface rings and original central head. Source axes measured independently.
lock=((y<.052)|((np.abs(y-.224)<.004)&(X<.24))|((np.abs(X-.235)<.004)&(y<.225))|((np.abs(X-.043)<.004)&(y<.225))|((np.abs(y-.69)<.004)&(X<.095))|((y>.685)&(y<.81)&(np.abs(X-.093)<.004))|((np.abs(X-.148)<.004)&(y>.43)&(y<.70))|((np.abs(y-.435)<.004)&(X<.15))|((np.abs(y-.69)<.004)&(X<.15))|((np.abs(y-.245)<.004)&(X<.16))|((np.abs(y-.445)<.004)&(X<.17))|((np.abs(X-.16)<.004)&(y>.245)&(y<.445))|((y>.54)&(y<.73)&((np.abs(X-.17)<.005)|(np.abs(X-.29)<.005)))|((x>.12)&(x<.29)&(np.abs(y-.749)<.004))).astype(np.uint8)
ls=C.CDLL(str(P/'libsimplify.so'));sz=C.c_size_t;ptr=C.c_void_p
simpl=ls.meshopt_simplifyWithAttributes;simpl.argtypes=[ptr,ptr,sz,ptr,sz,sz,ptr,sz,ptr,sz,ptr,sz,C.c_float,C.c_uint,ptr];simpl.restype=sz
lib=C.CDLL(str(P/'codec/libmeshopt.so'))
def fn(n,args,rest):q=getattr(lib,n);q.argtypes=args;q.restype=rest;return q
vb=fn('meshopt_encodeVertexBufferBound',[sz,sz],sz);ve=fn('meshopt_encodeVertexBuffer',[ptr,sz,ptr,sz,sz],sz);vd=fn('meshopt_decodeVertexBuffer',[ptr,sz,sz,ptr,sz],C.c_int)
ib=fn('meshopt_encodeIndexSequenceBound',[sz,sz],sz);ie=fn('meshopt_encodeIndexSequence',[ptr,sz,ptr,sz],sz);idd=fn('meshopt_decodeIndexSequence',[ptr,sz,sz,ptr,sz],C.c_int)
def sha(b):return hashlib.sha256(b).hexdigest()
def mk(label,target,error):
 out=np.empty_like(f);er=C.c_float();n=simpl(out.ctypes.data,f.ctypes.data,len(f),p.ctypes.data,len(p),12,a.ctypes.data,20,weights.ctypes.data,5,lock.ctypes.data,int(len(f)*target)//3*3,error,1,C.byref(er));ix=out[:n];verts=np.unique(ix);remap=np.full(len(p),-1,dtype=np.int32);remap[verts]=np.arange(len(verts));ni=np.ascontiguousarray(remap[ix],dtype='<u4');assert(np.all(ni>=0))
 missing=np.setdiff1d(np.flatnonzero(lock),verts); used=np.unique(f); dct={tuple(row):i for i,row in zip(verts,np.column_stack([p[verts],N[verts],uv[verts]]))}; coords={tuple(row) for row in p[verts]}; print('missing',[(int(i),bool(i in used),tuple(p[i]) in coords) for i in missing]); assert all((p[i,1]>=.03 or tuple(p[i]) in coords) for i in missing); data=[p[verts].astype('<f4').tobytes(),N[verts].astype('<f4').tobytes(),uv[verts].astype('<f4').tobytes(),ni.tobytes()]
 k=json.loads(source[20:20+n0]);b=bytearray();fallback=0
 for i,(raw,stride,count) in enumerate(zip(data,[12,12,8,4],[len(verts)]*3+[len(ni)])):
  if i==3:bound=ib(count,len(verts));buf=C.create_string_buffer(bound);nn=ie(buf,bound,ni.ctypes.data,count);decode=idd;mode='INDICES'
  else:bound=vb(count,stride);buf=C.create_string_buffer(bound);nn=ve(buf,bound,raw,count,stride);decode=vd;mode='ATTRIBUTES'
  enc=buf.raw[:nn];decoded=C.create_string_buffer(len(raw));assert decode(decoded,count,stride,enc,len(enc))==0 and decoded.raw==raw
  b.extend(b'\0'*((-len(b))%4));off=len(b);b.extend(enc);k['bufferViews'][i]={'buffer':1,'byteOffset':fallback,'byteLength':len(raw),'target':34963 if i==3 else 34962,'extensions':{'EXT_meshopt_compression':{'buffer':0,'byteOffset':off,'byteLength':len(enc),'byteStride':stride,'count':count,'mode':mode,'filter':'NONE'}}}
  if i!=3:k['bufferViews'][i]['byteStride']=stride
  fallback+=len(raw);k['accessors'][i]['count']=count
 textures={}
 for im in j['images']:
  idx=im['bufferView'];v=j['bufferViews'][idx];raw=bn[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];b.extend(b'\0'*((-len(b))%4));k['bufferViews'][idx]={'buffer':0,'byteOffset':len(b),'byteLength':len(raw)};b.extend(raw);textures[im['name']]=sha(raw)
 k['accessors'][0]['min']=p[verts].min(0).tolist();k['accessors'][0]['max']=p[verts].max(0).tolist();k['accessors'][3]['min']=[0];k['accessors'][3]['max']=[len(verts)-1]
 k['extensionsUsed']=['EXT_meshopt_compression'];k['extensionsRequired']=['EXT_meshopt_compression'];k['buffers']=[{'byteLength':len(b)},{'byteLength':fallback,'extensions':{'EXT_meshopt_compression':{'fallback':True}}}]
 jsonb=json.dumps(k,separators=(',',':')).encode();jsonb+=b' '*((-len(jsonb))%4);b.extend(b'\0'*((-len(b))%4));g=struct.pack('<4sII',b'glTF',2,28+len(jsonb)+len(b))+struct.pack('<I4s',len(jsonb),b'JSON')+jsonb+struct.pack('<I4s',len(b),b'BIN\0')+b
 (P/(label+'.glb')).write_bytes(g);return {'label':label,'sourceFileSHA':sha(source),'sourceTris':len(f)//3,'tris':len(ix)//3,'vertices':len(verts),'lockedCount':int(lock.sum()),'lockedRetained':int(lock[verts].sum()),'error':er.value,'bytes':len(g),'sha':sha(g),'imageHashes':textures,'allRetainedArraysNativeCodecByteExact':True}
r=[mk('titan-lod',.34,.0018)];(P/'lod-receipt.json').write_text(json.dumps(r,indent=2));print(r)
