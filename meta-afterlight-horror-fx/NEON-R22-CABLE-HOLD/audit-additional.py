"""Source actual Blender BVH collision/contact audit, six real phases + both extreme deformations."""
from pathlib import Path
import json,numpy as np,collections,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path.cwd();man=json.load(open('source-world/manifest.json'))
def bvh(v,f):return BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0)
world=[]
for m in man:
 v=np.fromfile(P/'source-world'/f"{m['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(P/'source-world'/f"{m['i']}.i",'<u4').reshape(-1,3);world.append((m['name'],bvh(v,f),v.min(0),v.max(0)))
# Actual old signs and source R21 casing, all exact reconstructed geometry.
G=json.load(open('zone-geometry.json'));V=np.fromfile('zone-V.bin','<f4').reshape(-1,3);I=np.fromfile('zone-indices.bin','<u4').reshape(-1,3);K=np.fromfile('zone-K.bin','<f4').reshape(-1,3);signs={};anchor={x['id']:x for x in json.load(open('new-anchors.json'))}
for k,g in enumerate(G):
 o=g['vertexStart'];e=G[k+1]['vertexStart'] if k+1<len(G) else len(V);verts=V[o:e];ix=I[g['indexStart']//3:(g['indexStart']+g['indexCount'])//3]-o
 signs[g['id']]=(bvh(verts,ix),verts.min(0),verts.max(0))
HV=np.fromfile('housing-V.bin','<f4').reshape(-1,3);HI=np.fromfile('housing-I.bin','<u4').reshape(-1,3);HT=bvh(HV,HI);HL=HV.min(0);HH=HV.max(0)
occupied=[]
for s in json.load(open('charts2.json'))['signs']:occupied.append((np.array(s['bounds'][0])-.12,np.array(s['bounds'][1])+.12,'oldSign'))
for p in json.load(open('plants-conformed.json'))['plants']:
 lo,hi=p['mid']['bounds']['min'],p['mid']['bounds']['max'];basis=np.stack([p['right'],[0,1,0],p['normal']],1);v=np.array([[x,y,z]for x in [lo[0],hi[0]]for y in [lo[1],hi[1]]for z in [lo[2],hi[2]]])@basis.T+np.array(p['origin']);occupied.append((v.min(0)-.12,v.max(0)+.12,'plant'))
for p in json.load(open('old-panels.json')):occupied.append((np.array(p['lo'])-.035,np.array(p['hi'])+.035,'panel'))
for t in json.load(open('old-forest.json'))+json.load(open('old-rubble-runtime.json')):
 y=t.get('y',0);R=t['radius'];h=t.get('height',8);occupied.append((np.array([t['x']-R,y-.05,t['z']-R]),np.array([t['x']+R,y+h,t['z']+R]),'treeOrRubble'))
# R15 conservative sign envelope already independently passed all previous source/protected checks.
plans=json.load(open('wire-additional-proposals.json'));P0=np.fromfile('wire-V.bin','<f4').reshape(-1,3);M=np.fromfile('wire-M.bin','<f4').reshape(-1,3);F=np.fromfile('wire-I.bin','<u4').reshape(-1,3)
A=BVHTree.FromPolygons([(0,0,0),(1,0,0),(0,1,0)],[(0,1,2)],all_triangles=True)
B=BVHTree.FromPolygons([(.2,.2,-1),(.2,.2,1),(.8,.2,0)],[(0,1,2)],all_triangles=True);assert A.overlap(B)
accepted=[];swept=[];reject=collections.Counter();records=[]
for p in plans:
 v=P0[p['base']:p['base']+p['count']];motion=M[p['base']:p['base']+p['count']];f=F[p['first']//3:(p['first']+p['indexCount'])//3]-p['base'];assert f.min()==0 and f.max()<len(v)
 lo=(v-np.abs(motion)).min(0);hi=(v+np.abs(motion)).max(0)
 oldBounds=anchor[p['id']]['boundsConservative'];bad=[]
 if np.any(lo<np.array(oldBounds[0])-1e-5)or np.any(hi>np.array(oldBounds[1])+1e-5):bad.append('outsideProtectedOwnerEnvelope')
 if any(np.all(lo<=b)and np.all(hi>=a)for a,b,k in occupied):bad.append('oldProtectedAABB')
 edges=collections.Counter(tuple(sorted([int(t[i]),int(t[(i+1)%3])]))for t in f for i in range(3));assert set(edges.values())=={2}
 loop=p['recipe'] in [0,3];side=p['sides'];n=p['ringN'];sf=(n-1)*side*2
 def endpoint(face):return face<side*2 or (loop and face>=sf-side*2 and face<sf) or (face>=sf and ((face-sf)%2==0 or loop))
 def anchorVertices():return list(range(side))+([i for i in range((n-1)*side,n*side)]if loop else [])+[n*side]+([n*side+1]if loop else [])
 assert np.max(np.abs(motion[anchorVertices()]))==0
 supports=[];worldPairs=oldOther=housingPairs=selfPairs=0;minArea=1e9;minVol=1e9
 if not bad:
  for amp in [-1.,1.,0.,math.sin(4*.9+p['id']*.73),math.sin(4.7*.9+p['id']*.73),math.sin(5.4*.9+p['id']*.73),math.sin(6.1*.9+p['id']*.73)]:
   vv=(v+motion*amp).astype('<f4');T=bvh(vv,f);tri=vv[f].astype('f8');area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1);vol=np.einsum('ij,ij->i',tri[:,0],np.cross(tri[:,1],tri[:,2])).sum()/6;minArea=min(minArea,float(area.min()));minVol=min(minVol,float(vol))
   if minArea<1e-10 or minVol<=1e-8:bad.append('degenerateVolume');break
   for name,W,mn,mx in world:
    if np.any(lo>mx)or np.any(hi<mn):continue
    worldPairs+=len(T.overlap(W))
   for sid,(Q,mn,mx) in signs.items():
    if np.any(lo>mx)or np.any(hi<mn):continue
    pairs=T.overlap(Q)
    if sid==p['id']:
     ok=[(a,b)for a,b in pairs if 24<=b<36 and endpoint(a)];oldOther+=len(pairs)-len(ok)
     start={b for a,b in ok if a<side*2 or a>=sf and (a-sf)%2==0};end={b for a,b in ok if sf-side*2<=a<sf or a>=sf and (a-sf)%2==1}
     supports.append([len(ok),len(start),len(end)])
    else:oldOther+=len(pairs)
   if np.all(lo<=HH)and np.all(hi>=HL):housingPairs+=len(T.overlap(HT))
   for a,b in T.overlap(T):
    if a>=b or set(f[a])&set(f[b]):continue
    selfPairs+=1
   if worldPairs or oldOther or housingPairs or selfPairs:break
 if worldPairs:bad.append('sourceWorldCollision')
 if oldOther:bad.append('oldNonrailCollision')
 if housingPairs:bad.append('oldR21HousingCollision')
 if selfPairs:bad.append('selfCollision')
 if not bad and (len(supports)!=7 or any(x[1]<1 or loop and x[2]<1 for x in supports)):bad.append('unattachedRailEndpoint')
 if bad:reject.update(set(bad));records.append({'id':p['id'],'attempt':p['attempt'],'reason':bad,'supports':supports,'pairs':[worldPairs,oldOther,housingPairs,selfPairs]});continue
 p['support']=supports;p['bounds']=[lo.tolist(),hi.tolist()];p['minArea']=minArea;p['minVolume']=minVol;accepted.append(p)
print('eligible physical variants',len(accepted),'signs',len({p['id']for p in accepted}),'reject',reject,'districts',sorted({p['district']for p in accepted}),flush=True)
json.dump(accepted,open('wire-additional-physical.json','w'),separators=(',',':'))
json.dump({'proposed':len(plans),'physicalVariants':len(accepted),'eligibleSigns':len({p['id']for p in accepted}),'oldWorldTriangles':sum(m['triangles']for m in man),'oldSignTriangles':len(I),'oldHousingTriangles':len(HI),'phasesPerWire':7,'protectedBounds':len(occupied),'rejects':dict(reject),'rejections':records},open('wire-additional-physical-receipt.json','w'),indent=2)
