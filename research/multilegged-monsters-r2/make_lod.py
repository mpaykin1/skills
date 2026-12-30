import ctypes as C,numpy as np,pathlib,struct,json,hashlib,sys,os
P=pathlib.Path.cwd();raw=pathlib.Path(os.environ.get('RAW_DIR','raw'));src=pathlib.Path(os.environ['SOURCE_GLTF'])
d=np.load(raw/'source.npz');p=np.ascontiguousarray(d['p'],dtype=np.float32);f=np.ascontiguousarray(d['ix'],dtype=np.uint32);uv=d['uv'];N=d['norm'];a=np.ascontiguousarray(np.column_stack([N,uv]),dtype=np.float32);weights=np.array([.15,.15,.15,.45,.45],dtype=np.float32)
x,y,z=p.T;z=np.abs(z)
# Joint and cut support: keep every toe/sole vertex; preserve source intersections near axial cut planes.
lock=((y<.047)|((np.abs(y-.495)<.006)&(z<.165))|((np.abs(y-.815)<.006)&(z<.14))|((np.abs(y-.475)<.006)&(z<.132))|((np.abs(y-.835)<.006)&(z<.132))|((np.abs(z-.128)<.005)&(y>.475)&(y<.835))|((np.abs(z-.161)<.005)&(y<.495))|((np.abs(z-.139)<.005)&(y>.815))|((y>.73)&(y<.88)&((np.abs(z-.103)<.005)|(np.abs(z-.209)<.005)))).astype(np.uint8)
ls=C.CDLL(str(P/'libsimplify.so'));sz=C.c_size_t;ptr=C.c_void_p
simpl=ls.meshopt_simplifyWithAttributes;simpl.argtypes=[ptr,ptr,sz,ptr,sz,sz,ptr,sz,ptr,sz,ptr,sz,C.c_float,C.c_uint,ptr];simpl.restype=sz
lib=C.CDLL(str(P/'codec/libmeshopt.so'))
def fn(n,args,rest):q=getattr(lib,n);q.argtypes=args;q.restype=rest;return q
vb=fn('meshopt_encodeVertexBufferBound',[sz,sz],sz);ve=fn('meshopt_encodeVertexBuffer',[ptr,sz,ptr,sz,sz],sz);vd=fn('meshopt_decodeVertexBuffer',[ptr,sz,sz,ptr,sz],C.c_int)
ib=fn('meshopt_encodeIndexSequenceBound',[sz,sz],sz);ie=fn('meshopt_encodeIndexSequence',[ptr,sz,ptr,sz],sz);idd=fn('meshopt_decodeIndexSequence',[ptr,sz,sz,ptr,sz],C.c_int)
def sha(b):return hashlib.sha256(b).hexdigest()
def mk(label,target,error):
 out=np.empty_like(f);er=C.c_float();n=simpl(out.ctypes.data,f.ctypes.data,len(f),p.ctypes.data,len(p),12,a.ctypes.data,20,weights.ctypes.data,5,lock.ctypes.data,int(len(f)*target)//3*3,error,1,C.byref(er));ix=out[:n];verts=np.unique(ix);remap=np.full(len(p),-1,dtype=np.int32);remap[verts]=np.arange(len(verts));ni=np.ascontiguousarray(remap[ix],dtype='<u4');assert(np.all(ni>=0))
 normal=np.fromfile(raw/'view2.bin',dtype='i1').reshape(-1,4)[verts].copy();data=[p[verts].astype('<f4').tobytes(),normal.tobytes(),uv[verts].astype('<f4').tobytes(),ni.tobytes()]
 source=src.read_bytes();n0=struct.unpack_from('<I',source,12)[0];j=json.loads(source[20:20+n0]);texture=(raw/'view0.bin').read_bytes();bin=bytearray(texture);bin.extend(b'\0'*((-len(bin))%4));j['bufferViews'][0]={'buffer':0,'byteOffset':0,'byteLength':len(texture)};fallback=0
 for i,(b,stride,count) in enumerate(zip(data,[12,4,8,4],[len(verts)]*3+[len(ni)])):
  if i==3:bound=ib(count,len(verts));buf=C.create_string_buffer(bound);nn=ie(buf,bound,ni.ctypes.data,count);decode=idd;mode='INDICES'
  else:bound=vb(count,stride);buf=C.create_string_buffer(bound);nn=ve(buf,bound,b,count,stride);decode=vd;mode='ATTRIBUTES'
  enc=buf.raw[:nn];decoded=C.create_string_buffer(len(b));assert decode(decoded,count,stride,enc,len(enc))==0 and decoded.raw==b
  bin.extend(b'\0'*((-len(bin))%4));off=len(bin);bin.extend(enc);j['bufferViews'][i+1]={'buffer':1,'byteOffset':fallback,'byteLength':len(b),'target':34963 if i==3 else 34962,'extensions':{'EXT_meshopt_compression':{'buffer':0,'byteOffset':off,'byteLength':len(enc),'byteStride':stride,'count':count,'mode':mode,'filter':'NONE'}}}
  if i!=3:j['bufferViews'][i+1]['byteStride']=stride
  fallback+=len(b);j['accessors'][i]['count']=count
 j['accessors'][0]['min']=p[verts].min(0).tolist();j['accessors'][0]['max']=p[verts].max(0).tolist()
 j['buffers']=[{'byteLength':len(bin)},{'byteLength':fallback,'extensions':{'EXT_meshopt_compression':{'fallback':True}}}]
 jsonb=json.dumps(j,separators=(',',':')).encode();jsonb+=b' '*((-len(jsonb))%4);bin.extend(b'\0'*((-len(bin))%4));g=struct.pack('<4sII',b'glTF',2,28+len(jsonb)+len(bin))+struct.pack('<I4s',len(jsonb),b'JSON')+jsonb+struct.pack('<I4s',len(bin),b'BIN\0')+bin
 (P/(label+'.glb')).write_bytes(g);return {'label':label,'sourceTris':len(f)//3,'tris':len(ix)//3,'vertices':len(verts),'lockedCount':int(lock.sum()),'lockedRetained':int(lock[verts].sum()),'error':er.value,'bytes':len(g),'sha':sha(g),'textureSha':sha(texture)}
r=[mk('lod75',.75,.001),mk('lod50',.50,.0015),mk('lod35',.35,.0025)];(P/'lod-receipt.json').write_text(json.dumps(r,indent=2));print(r)
