import os
import json,numpy as np,base64,ctypes as C,hashlib,pathlib,zlib
a=json.loads(open('heroAsset.mjs').read().split('asset=',1)[1].rstrip(';\n'))
P=base64.b64decode(a['p']);U=base64.b64decode(a['u']);N=base64.b64decode(a['n']);I=base64.b64decode(a['i']);count=len(P)//6
A=np.zeros((count,16),np.uint8);A[:,:6]=np.frombuffer(P,np.uint8).reshape(-1,6);A[:,6:10]=np.frombuffer(U,np.uint8).reshape(-1,4);A[:,10:13]=np.frombuffer(N,np.uint8).reshape(-1,3)
I=np.frombuffer(I,np.uint32 if a['i4'] else np.uint16).astype(np.uint32);raw=A.tobytes()
lib=C.CDLL(str(pathlib.Path(os.environ['MESHOPT_CODEC_LIBRARY']).resolve()));sz=C.c_size_t;ptr=C.c_void_p
def fn(n,args,rest):q=getattr(lib,n);q.argtypes=args;q.restype=rest;return q
vb=fn('meshopt_encodeVertexBufferBound',[sz,sz],sz);ve=fn('meshopt_encodeVertexBuffer',[ptr,sz,ptr,sz,sz],sz);vd=fn('meshopt_decodeVertexBuffer',[ptr,sz,sz,ptr,sz],C.c_int)
ib=fn('meshopt_encodeIndexSequenceBound',[sz,sz],sz);ie=fn('meshopt_encodeIndexSequence',[ptr,sz,ptr,sz],sz);idd=fn('meshopt_decodeIndexSequence',[ptr,sz,sz,ptr,sz],C.c_int)
buf=C.create_string_buffer(vb(count,16));n=ve(buf,len(buf),raw,count,16);enc=buf.raw[:n];dec=C.create_string_buffer(len(raw));assert vd(dec,count,16,enc,len(enc))==0 and dec.raw==raw
buf=C.create_string_buffer(ib(len(I),count));n=ie(buf,len(buf),I.ctypes.data,len(I));encI=buf.raw[:n];dec=C.create_string_buffer(len(I)*4);assert idd(dec,len(I),4,encI,len(encI))==0 and dec.raw==I.tobytes()
out={k:v for k,v in a.items() if k not in ['p','u','n','i','i4']};out.update({'v':base64.b64encode(enc).decode(),'i':base64.b64encode(encI).decode(),'count':count,'indexCount':len(I),'sourceStride':16})
dst='export const asset='+json.dumps(out,separators=(',',':'))+';\n';open('heroAsset-meshopt.mjs','w').write(dst)
print({'rawCompressedGzip':len(zlib.compress(open('heroAsset.mjs','rb').read(),9)),'meshoptGzip':len(zlib.compress(dst.encode(),9)),'meshoptVertexBytes':len(enc),'meshoptIndexBytes':len(encI),'vertices':count,'indices':len(I),'nativeByteExact':True})
