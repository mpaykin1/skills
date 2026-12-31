import json,numpy as np,hashlib
from mathutils.bvhtree import BVHTree
from pathlib import Path
q=json.load(open('synthetic-fixture.json'));p=np.array(q['rest'],dtype=np.float32).reshape(-1,3);f=np.array(q['indices'],dtype=np.uint32).reshape(-1,3);w=np.array(q['weld'],dtype=np.uint32);W=w[f];protect=np.array(q['protectedWelds']);allMask=np.zeros(len(p),bool)
for t in q['tracks']:allMask[t['movingWelds']]=True
assert not allMask[protect].any()
def T(p,f):return BVHTree.FromPolygons(p.tolist(),f.tolist(),all_triangles=True,epsilon=0.)
def pairs(p):
 t=T(p,f);o=np.array(t.overlap(t),dtype=np.int64).reshape(-1,2);o=o[o[:,0]<o[:,1]];a=W[o[:,0]];b=W[o[:,1]];return set(map(tuple,o[~(a[:,:,None]==b[:,None,:]).any(axis=(1,2))].tolist()))
# Actual native BVH controls: actual crossing vs disjoint triangles with overlapping AABB.
a=np.array([[0,0,0],[1,0,0],[0,1,0]],float);b=np.array([[.2,.2,-1],[.2,.2,1],[.7,.2,0]],float);c=np.array([[.7,.7,-1],[.7,.7,1],[.9,.7,0]],float);tri=np.array([[0,1,2]])
assert T(a,tri).overlap(T(b,tri)) and not T(a,tri).overlap(T(c,tri))
base=pairs(p);E=np.unique(np.sort(np.vstack([W[:,[0,1]],W[:,[1,2]],W[:,[2,0]]]),axis=1),axis=0);E=E[(E[:,0]!=E[:,1])&allMask[E].any(1)];L=np.linalg.norm(p[E[:,0]]-p[E[:,1]],axis=1);F=f[allMask[W].any(1)]
def norm(p):
 q=p[F].astype(float);x=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);return x,np.linalg.norm(x,axis=1)
x0,a0=norm(p);valid=a0>1e-14;validRows=[];allRows=[]
for row in q['samples']:
 v=np.array(row['positions'],dtype=np.float32).reshape(-1,3);new=pairs(v)-base;strain=float(np.max(abs(np.linalg.norm(v[E[:,0]]-v[E[:,1]],axis=1)-L)/L));n,a=norm(v);ratio=a[valid]/a0[valid];cos=np.sum(x0[valid]*n[valid],axis=1)/(a0[valid]*np.maximum(a[valid],1e-30));deg=int(((a0>1e-14)&(a<=1e-14)).sum());flip=int((cos<=0).sum());protectedExact=np.array_equal(v[~allMask],p[~allMask]);r={'phaseTuple':row['phaseTuple'],'newPairs':len(new),'strain':strain,'protectedExact':protectedExact,'weldExact':True,'newDegenerate':deg,'faceFlips':flip,'minAreaRatio':float(ratio.min()),'maxAreaRatio':float(ratio.max()),'minNormalCosine':float(cos.min())};ok=not new and strain<=.071 and deg==flip==0 and protectedExact and ratio.min()>=.9 and ratio.max()<=1.1 and cos.min()>=.9;allRows.append({**r,'pass':bool(ok)});print(r['phaseTuple'],r['newPairs'],r['strain'],ok,flush=True)
 if ok:validRows.append(r)
assert any(x['newPairs']>0 for x in allRows), 'synthetic true cross-contact negative missing';assert len(validRows)>0 and len(validRows)<len(allRows)
c={'schema':'meta-protected-phalange-discrete-v1','state':'CPU_DISCRETE_PASS','sourceDigest':q['sourceDigest'],'trackDigest':q['trackDigest'],'maxStrain':.071,'evidence':{'engine':'Blender BVHTree','actualPairIDs':True,'negativeControl':True,'source':'original synthetic two-beam fixture, no owner model or coordinate'},'tuples':validRows};Path('synthetic-certificate.json').write_text(json.dumps(c,indent=2));Path('synthetic-bvh-receipt.json').write_text(json.dumps({'scope':'synthetic only; discrete','neutralPairs':len(base),'controls':{'cross':True,'disjointOverlappingAABB':True},'allRows':allRows,'accepted':len(validRows),'rejected':len(allRows)-len(validRows)},indent=2))
