import json,numpy as np
from source_derived_variation import *
# A synthetic closed box with exact duplicated seam vertex, not any owner data.
P=np.array([[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,2,-1],[1,2,-1],[1,2,1],[-1,2,1]],np.float32)
I=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]],np.uint32)
N=0
def test(name,fn):
 global N
 fn();N+=1;print('PASS',name)
def raises(fn):
 try:fn()
 except ValueError:return
 raise AssertionError('expected fail-closed validation')
def pos():
 r,Q,patch=qualify_vertical(P,I,[[0,0,2,2,.22]],.25,.5,ray_uniform=240,ray_vertex=10)
 assert r['status']=='PASS' and np.array_equal(P[:,[0,2]],Q[:,[0,2]]) and np.array_equal(P[:4],Q[:4]) and np.max(Q[:,1])>2 and r['projectedRayLayerComparisons']>0 and r['orientationFlips']==0
def negative():
 r,Q,p=qualify_vertical(P,I,[[0,0,1,1,-1.4]],.25,.5,ray_uniform=20)
 assert r['status']=='HOLD' and Q is None and p is None
def swapped():
 rays=projected_rays(P.astype(float),I,seed=14,uniform=40,vertex=0);Q=P.copy();Q[4:,1]=-2
 assert audit_depth_order(Q,I,rays)['flips']>0
def packing():
 box=lambda x:{'lo':[-x,0,-1],'hi':[x,1,1],'jitterZ':0}
 r=pack_rows([{'items':[box(1),box(1.5)],'gaps':[2]},{'items':[box(.9)],'gaps':[]}],-2,[0,1.2],[2.1],1.5)
 assert len(r['positions'])==3 and min(r['pairGaps'])>=1.5
 z=(r['rows'][0]['maxZ']+r['rows'][1]['minZ'])/2
 assert corridor_clearance(r['bounds'],[[x,z] for x in np.linspace(-5,5,100)],.5)['pass']
 assert not corridor_clearance(r['bounds'],[[r['positions'][0][0],r['positions'][0][2]]],.5)['pass']
def bad_pack():raises(lambda:pack_rows([{'items':[{'lo':[0,0,0],'hi':[1,1,1]},{'lo':[0,0,0],'hi':[1,1,1]}],'gaps':[.1]}],0,[0],[],1))
def anchors():
 a=triangle_anchor(P,I,2,[.25,.25,.5])
 assert np.allclose(a,[.5,2,0]);raises(lambda:triangle_anchor(P,I,2,[-.1,.6,.5]));raises(lambda:triangle_anchor(P,I,120,[.2,.3,.5]))
test('positive smooth source-only qualification',pos)
test('non-positive Jacobian fail-closed',negative)
test('intentional vertical layer inversion is detected',swapped)
test('irregular source AABB packing and clear corridor',packing)
test('insufficient pair gap rejected',bad_pack)
test('actual barycentric anchor and invalid-anchor negatives',anchors)
def visibility():
 plate=np.array([[-1,-1,0],[1,-1,0],[0,1,0]],np.float32);faces=np.array([[0,1,2]],np.uint32)
 assert visual_anchor_visibility([(plate,faces)],[0,0,-2],[0,0,-.1])['visible']
 hit=visual_anchor_visibility([(plate,faces)],[0,0,-2],[0,0,2]);assert not hit['visible'] and hit['blocker']['triangle']==0 and abs(hit['occlusionGap']-2)<1e-6
test('actual camera-to-anchor triangle occlusion positive and negative',visibility)
test('source stream invalid indices rejected',lambda:raises(lambda:qualify_vertical(P,np.array([[0,1,99]]),[],0,.1)))
print(json.dumps({'status':'PASS','tests':N}))
