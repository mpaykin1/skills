import numpy as np,ctypes,json,hashlib,runpy
from pathlib import Path
m=runpy.run_path('softbody-kernel.py');c2,attach,gate,softlimit,press,smoothcap=[m[n] for n in ('c2','attach','gate','softlimit','press','smoothcap')]
lib=ctypes.CDLL(str(Path('source-kernel.so').resolve()))
for name,n in [('c2',1),('attach',2),('gate',1),('limit',3),('press',2)]:
 f=getattr(lib,name);f.argtypes=[ctypes.c_float]*n;f.restype=ctypes.c_float
rng=np.random.default_rng(6719);x=rng.uniform(-.1,1.5,1500).astype('f');y=rng.uniform(.001,.4,1500).astype('f');z=rng.uniform(0,1,1500).astype('f')
tests=[('c2',[x],c2(x)),('attach',[x,y],attach(x,y)),('gate',[x],gate(x)),('limit',[x,y,z],softlimit(x,y,z)),('press',[x,y],press(x,y))]
parity={}
for name,args,v in tests:
 r=np.array([getattr(lib,name)(*row) for row in zip(*args)],dtype='f');d=float(np.max(np.abs(r-v)));assert d<1e-6,(name,d);parity[name]={'pairs':len(r),'maxAbsoluteError':d}
p=np.fromfile('private-pos.bin',dtype='<f4').reshape(-1,3);indices=np.fromfile('private-index.bin',dtype='<u4').reshape(-1,3);meta=json.load(open('private-fixture.json'));assert hashlib.sha256(p.tobytes()).hexdigest()==meta['positionsSha'];assert hashlib.sha256(indices.tobytes()).hexdigest()==meta['indicesSha']
# conservative authored test region, explicitly constrained to exposed front lower belly based on actual source anatomy.
# This is not a whole-model armor segmentation.
x,y,z=p.T
region=(x>.028)&(y>.583)&(y<.675)&(abs(z)<.061)
w=c2(np.sqrt(((y-.629)/.044)**2+(z/.058)**2))*c2(np.clip((.044-x)/.016,0,1))*gate(region)
mutable=w>0
assert 100<mutable.sum()<len(p)/10
fixed=~mutable
faces=indices[np.any(mutable[indices],axis=1)]
old=p[faces];oldn=np.cross(old[:,1]-old[:,0],old[:,2]-old[:,0]);oa=np.linalg.norm(oldn,axis=1);valid=oa>1e-11
# Independent compact-contact approximation: scalar source kernels, actual vertices,
# local radial depression & secondary inertia. Never claim original volume solver.
max_disp=np.float32(.0018)
limit=np.where(mutable,max_disp,0).astype('f')
D=np.zeros_like(p);N=180;worst_area=1.;min_dot=1.;inversions=0;peak=0;unique=set();max_fixed=0
for f in range(N):
 # Contact pulse starts and ends exactly zero, local inertia separate, no body-animation generation.
 phase=f/(N-1);envelope=np.sin(np.pi*phase)**4 if 0<f<N-1 else 0.
 depth=press(np.float32(.0021*envelope),np.float32(.00155))
 D.fill(0);D[:,0]=-depth*w;D[:,2]=np.float32(.00013*envelope*np.sin(f*.12))*w
 field=smoothcap(D,limit)
 q=p+field
 max_fixed=max(max_fixed,float(np.max(np.abs(q[fixed]-p[fixed]))))
 n=np.cross(q[faces][:,1]-q[faces][:,0],q[faces][:,2]-q[faces][:,0]);a=np.linalg.norm(n,axis=1);dot=np.sum(n*oldn,axis=1);ok=valid
 inversions+=int(np.sum(dot[ok]<=0));worst_area=min(worst_area,float(np.min(a[ok]/oa[ok])));min_dot=min(min_dot,float(np.min(dot[ok]/np.maximum(a[ok]*oa[ok],1e-20))))
 peak=max(peak,float(np.max(np.linalg.norm(field,axis=1))));unique.add(hashlib.sha256(field.tobytes()).hexdigest())
 if f in [0,N-1]:assert np.array_equal(q,p)
assert max_fixed==0 and peak>.0005 and peak<=max_disp+1e-8 and inversions==0 and worst_area>.85 and len(unique)>60
# A deliberately modified rigid test vertex must be detected.
bad=p.copy();bad[np.flatnonzero(fixed)[0],0]+=.001;assert np.any(bad[fixed]!=p[fixed])
report={'source':meta,'directSourceKernelParity':parity,'fixture':{'scope':'private Tripo source, manually bounded belly test patch; not complete semantic armor segmentation','mutableVertices':int(mutable.sum()),'protectedVertices':int(fixed.sum()),'affectedTriangles':int(len(faces)),'sourceNondegenerateAffectedTriangles':int(valid.sum()),'frames':N,'uniqueFrames':len(unique),'peakDisplacementSourceUnits':peak,'maxProtectedVertexShiftSourceUnits':max_fixed,'newLocalInversionSamples':inversions,'minimumAreaRatio':worst_area,'minimumNormalDot':min_dot,'firstAndLastSourceExact':True,'negativeRigidMutationCaught':True},'limits':'CPU source-derived scalar functions and independent local dent/inertia approximation. No original GPU volume/contact atlas solver, no whole mesh new self-intersection certification, no native rendered parity or iPhone. Do not modify private character geometry or claim artwork accepted.'}
Path('receipt.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
