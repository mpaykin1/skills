import json,zlib,zstandard,numpy as np,pathlib,sys,hashlib,time
r=pathlib.Path('.')
name=sys.argv[1] if len(sys.argv)>1 else 'Ironback'
spec=json.loads(zlib.decompress((r/'../w13m/recipes'/f'{name}.morph.deflate').read_bytes()));raw=(r/'../w13m/recipes'/f'{name}.morph-map.raw').read_bytes();n=spec['count'];smap=np.fromfile(r/'recipes'/f'{name}.source-order.u32','<u4');v=np.fromfile(r/'recipes'/f'{name}.values.i32','<i4').reshape(36,n).astype(np.int64);assert len(smap)==n
first=np.zeros(spec['sourceVertices'],np.int32);width=np.zeros_like(first)
for g in spec['records']:
 w=g['n']+1
 for i in range(g['m']+1):q=g['start']+i*w;first[q:q+w]=q;width[q:q+w]=w
seen=np.full(len(first),-1,np.int32);ix=np.full((7,n),-1,np.int32)
for i,k1 in enumerate(smap):
 k=int(k1);f=int(first[k]);w=int(width[k]);ix[0,i]=seen[k]
 if k-1>=f:ix[1,i]=seen[k-1]
 if k-w>=0 and width[k-w]==w and first[k-w]==f-w:ix[2,i]=seen[k-w]
 if ix[1,i]>=0 and ix[2,i]>=0 and k-w-1>=0:ix[3,i]=seen[k-w-1]
 if k-2>=f:ix[4,i]=seen[k-2]
 if k-2*w>=0 and width[k-2*w]==w and first[k-2*w]==f-2*w:ix[5,i]=seen[k-2*w]
 for j in range(2,5):
  if k-j>=f and seen[k-j]>=0:ix[6,i]=seen[k-j];break
 seen[k]=i
has=ix>=0;safe=np.maximum(ix,0);D,L,U,G,L2,U2,N=has
def pred(d,mode):
 a=np.where(has,d[safe],0);du,l,u,g,l2,u2,nx=a
 p=np.where(L,l,np.where(U,u,nx))
 both=L&U
 p=np.where(both,np.floor((l+u)/2+.5).astype(np.int64),p)
 grad=l+u-g
 if mode==0: pp=grad
 elif mode==1:pp=np.maximum(np.minimum(l,u),np.minimum(np.maximum(l,u),grad))
 elif mode==2:
  dl=np.abs(grad-l);dd=np.abs(grad-u);dg=np.abs(grad-g)
  pp=np.where((dl<=dd)&(dl<=dg),l,np.where(dd<=dg,u,g))
 elif mode==3:pp=np.where(L2,2*l-l2,grad)
 elif mode==4:pp=np.where(U2,2*u-u2,grad)
 elif mode==5:pp=np.floor((l+u)/2+.5).astype(np.int64)
 elif mode==6:pp=l
 elif mode==7:pp=u
 else:raise ValueError(mode)
 p=np.where(G,pp,p)
 return np.where(D,du,p)
def zig(a):
 assert np.min(a)>=-2147483648 and np.max(a)<=2147483647
 return ((a<<1)^(a>>31)).astype(np.uint32)
def varout(a):
 o=bytearray()
 for z in a.ravel():
  z=int(z)
  while z>127:o.append((z&127)|128);z>>=7
  o.append(z)
 return bytes(o)
def splitlow(b):
 b=np.asarray(b,dtype=np.uint32).ravel();low=((b&127)|((b>=128).astype('u4')<<7)).astype('u1').tobytes();return low+varout(b[b>=128]>>7)
def zsize(a):
 # compress single channel low bytes + high varints; actual exact bytes
 return len(zstandard.ZstdCompressor(level=5).compress(splitlow(a)))
def original_raw():
 bits=np.array([zig(a-pred(a,0)) for a in v])
 o=bytearray(raw[:spec['fallbackMapLength']])
 for a in bits:o.extend(varout(a))
 assert bytes(o)==raw,'source baseline predictor mismatch'
 return bits
orig=original_raw();print(name,'baseline exact recomputed',len(raw),flush=True)
t0=time.time();modes=[];result=[];ex=[e for f in spec['fields'] for e in f['ex']]
for i,a in enumerate(v):
 # refs previous correction of same kind/channel only. Optional sign/scale.
 refs=[(-1,0,1)]
 for j in range(i-6,-1,-6):
  for shift in [-1,0,1]:
   for sign in [1,-1]:refs.append((j,ex[j]-ex[i]+shift,sign))
 best=None
 for ref,shift,sign in refs:
  base=np.zeros(n,np.int64) if ref<0 else np.floor(sign*v[ref]*(2.**shift)+.5).astype(np.int64)
  d=a-base
  for mode in range(8):
   resid=zig(d-pred(d,mode));sz=zsize(resid)
   if best is None or sz<best[0]:best=(sz,ref,shift,sign,mode,resid)
 modes.append(list(best[1:5]));result.append(best[5]);print(name,i,'old',zsize(orig[i]),'new',best[0],'predictor',modes[-1],flush=True)
zv=np.stack(result);prefix=raw[:spec['fallbackMapLength']]
out=prefix+splitlow(zv.T);compressed=zstandard.ZstdCompressor(level=19).compress(out)
# check exact reconstruction in integer source order (independent of runtime)
for i,(ref,shift,sign,mode) in enumerate(modes):
 base=np.zeros(n,np.int64) if ref<0 else np.floor(sign*v[ref]*(2.**shift)+.5).astype(np.int64)
 d=v[i]-base
 unzig=(zv[i]>>1).astype(np.int64)^-(zv[i]&1).astype(np.int64)
 assert np.array_equal(unzig+pred(d,mode)+base,v[i])
new=dict(spec);new['predictors']=modes;new['format']='W16-cross-reference-lattice-splitlow';new['oldRawSHA']=hashlib.sha256(raw).hexdigest();new['fields']=[{k:x[k] for k in ['target','kind','ex','decodedSHA']} for x in spec['fields']]
sd=zlib.compress(json.dumps(new,separators=(',',':')).encode(),9)
(r/'recipes'/f'{name}.morph16.deflate').write_bytes(sd);(r/'recipes'/f'{name}.morph16-map.zst').write_bytes(compressed)
receipt={'name':name,'old':len((r/'../w13m/recipes'/f'{name}.morph-map.zst').read_bytes()),'new':len(compressed),'spec':len(sd),'sourceFields':12,'sourceVertices':spec['sourceVertices'],'exportedCount':n,'oldRawSHA':new['oldRawSHA'],'mapZstdSHA':hashlib.sha256(compressed).hexdigest(),'newRawSHA':hashlib.sha256(out).hexdigest(),'newSpecSHA':hashlib.sha256(sd).hexdigest(),'crossRefs':sum(p[0]>=0 for p in modes),'sourcePredModes':modes,'time':round(time.time()-t0,2)}
(r/'recipes'/f'{name}.receipt.json').write_text(json.dumps(receipt,indent=2));print('RESULT',receipt,flush=True)
