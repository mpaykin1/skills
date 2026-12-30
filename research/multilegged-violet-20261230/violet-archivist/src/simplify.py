import os
import ctypes as C,numpy as np,pathlib,json,base64,hashlib
P=np.fromfile('pos.bin',np.float32).reshape(-1,3); U=np.fromfile('uv.bin',np.float32).reshape(-1,2); I=np.fromfile('idx.bin',np.uint32)
F=I.reshape(-1,3);PN=P[F]; fn=np.cross(PN[:,1]-PN[:,0],PN[:,2]-PN[:,0]); N=np.zeros_like(P)
for q in range(3):np.add.at(N,F[:,q],fn)
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
x,y,z=P.T; X=np.abs(x)
lock=((y>.34)|(y<-.454)|((x>.19)&(y>-.18)&(y<.22))|((np.abs(y+.25)<.003)&(X<.15))|((np.abs(X-.14)<.003)&(y>-.23)&(y<.32))|((np.abs(y-.10)<.003)&(X>.14))).astype(np.uint8)
a=np.ascontiguousarray(np.column_stack([N,U]),dtype=np.float32);weights=np.array([.2,.2,.2,.7,.7],dtype=np.float32)
lib=C.CDLL(str(pathlib.Path(os.environ['MESHOPT_SIMPLIFY_LIBRARY']).resolve())); sz=C.c_size_t;ptr=C.c_void_p
simpl=lib.meshopt_simplifyWithAttributes;simpl.argtypes=[ptr,ptr,sz,ptr,sz,sz,ptr,sz,ptr,sz,ptr,sz,C.c_float,C.c_uint,ptr];simpl.restype=sz
out=np.empty_like(I);err=C.c_float();n=simpl(out.ctypes.data,I.ctypes.data,len(I),P.ctypes.data,len(P),12,a.ctypes.data,20,weights.ctypes.data,5,lock.ctypes.data,int(len(I)*.52)//3*3,.0016,1,C.byref(err)); idx=out[:n];used=np.unique(idx);remap=np.full(len(P),-1,np.int32);remap[used]=np.arange(len(used));idx=remap[idx];print('source',len(P),len(I)//3,'LOD',len(used),len(idx)//3,'meshopt error',err.value,'locked retained',lock[used].sum(),lock.sum());print('uv',U.min(0),U.max(0))
# Keep exact source geometry/UV values in separate decoded original. Quantization of renderer arrays guarantees sub-0.02mm source-space max.
p=P[used];u=U[used];nrm=N[used]
pq=np.rint(p*60000).astype('<i2');uq=np.rint(u*65535).astype('<u2');nq=np.rint(nrm*127).astype('i1')
ep=float(np.max(np.linalg.norm(p-pq.astype('f4')/60000,axis=1)));eu=float(np.max(np.abs(u-uq.astype('f4')/65535)))
def b(a):return base64.b64encode(a.tobytes()).decode()
data={'p':b(pq),'u':b(uq),'n':b(nq),'i':b(idx.astype('<u2') if len(used)<65536 else idx.astype('<u4')),'i4':len(used)>=65536,'image':base64.b64encode(open('baseColor.bin','rb').read()).decode(),'wires':[]}
for i in range(5):
 w=np.fromfile(f'wire{i}-pos.bin',np.float32);n=np.fromfile(f'wire{i}-normal.bin',np.float32);f=np.fromfile(f'wire{i}-index.bin',np.uint16)
 data['wires'].append({'p':b(np.rint(w*60000).astype('<i2')),'n':b(np.rint(n*127).astype('i1')),'i':b(f)})
open('heroAsset.mjs','w').write('export const asset='+json.dumps(data,separators=(',',':'))+';\n')
r={'sourceVertices':len(P),'sourceTriangles':len(I)//3,'vertices':len(used),'triangles':len(idx)//3,'meshoptError':err.value,'lockedVertices':int(lock.sum()),'lockedRetained':int(lock[used].sum()),'maxPositionQuantizationM':ep,'maxUVQuantization':eu,'sourceExactSHA':'ed945444cd0c031d06df3637ac442bedcf39f17f968dd951ab0a745464dbf982','sourceHeroGeometrySHA':'25d2edf9e31176a41e81a361c4dcaa3a7be2345a6628b8dc4f2072be29d9cbd8'}
open('LOD.json','w').write(json.dumps(r,indent=2));print(r)
