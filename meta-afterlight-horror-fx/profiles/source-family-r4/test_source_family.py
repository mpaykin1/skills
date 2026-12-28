import numpy as np,json
from source_family_variation import *
P=np.array([[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,2,-1],[1,2,-1],[1,2,1],[-1,2,1]],np.float32);I=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]],np.uint32)
N=np.tile([0,1,0],(len(P),1)).astype(np.float32);tests=0
for fam in ['car','lamp','tree','house']:
 a=source_recipe(fam,27,P);assert a==source_recipe(fam,27,P) and a!=source_recipe(fam,43,P);fn,cut=shape_mapper(a);r,Q,n=audit_warp(P,I,fn,N,cut);assert r['status']=='PASS' and r['protectedLowerExact'];tests+=1
r,Q,n=audit_warp(P,I,lambda p:p*np.array([-1,1,1]),N);assert r['status']=='HOLD' and Q is None;tests+=1
a={'UV':np.arange(16).reshape(8,2),'M':np.arange(8)};assert attrs_exact(a,{k:v.copy() for k,v in a.items()});b={k:v.copy() for k,v in a.items()};b['UV'][0,0]=-1;assert not attrs_exact(a,b);tests+=1
f,c=affine_on_ground(P,17);r,Q,n=audit_warp(P,I,f,N);assert r['status']=='PASS' and float(Q[:,1].min())==0;tests+=1
r,placements=place_nonoverlapping([[[0,0,0],[1,1,1]]]*8,.1,23);assert r['status']=='PASS' and r['minGap']>=.1-1e-9;tests+=1
recipe=road_recipe(P,[-1,0,1],[2,2,2],31,12,2,1);f,c=road_mapper(recipe);r,Q,n=audit_warp(P,I,f,N);assert r['status']=='PASS';tests+=1
assert len(vertical_surface_hits(P,I,[[0,0],[9,9]]))==2 and vertical_surface_hits(P,I,[[0,0],[9,9]])==[2.,None];tests+=1
P2=np.concatenate([P,P+np.array([5,0,0],np.float32)]);I2=np.concatenate([I,I+len(P)])
lab=exact_disconnected_components(P2,I2);assert len(np.unique(lab))==2
parts=[extract_existing_component(P2,I2,lab,k,np.tile([0,1,0],(len(P2),1)),{'UV':np.zeros((len(P2),2),np.float32)}) for k in np.unique(lab)];assert all(len(x['I'])==len(I) for x in parts);tests+=1
r,cluster=generate_existing_rubble_cluster(parts,37,count=2,gap=.1);assert r['status']=='PASS' and len(cluster['parts'])==2 and r['minActualAABBGap']>=.1-1e-9;tests+=1
r,profile=calibrate_actual_road_profile(P,I,axis_samples=9);assert r['status']=='PASS' and len(profile['topX'])==9;tests+=1
r,s=generate_static_family(P,I,N,{'UV':np.zeros((len(P),2),np.float32)},'car',31,protectedVertexIds=[0,1,2,3]);assert r['status']=='PASS' and np.array_equal(P[:4],s['P'][:4]);tests+=1
print(json.dumps({'status':'PASS','tests':tests}))
