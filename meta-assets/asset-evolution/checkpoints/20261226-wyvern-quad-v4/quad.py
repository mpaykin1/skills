"""Folded-wing support candidate for Tailfin-derived Wyvern skeletons.
Preserves original geometry, skinning and all existing clips. CPU NumPy/SciPy."""
import argparse,hashlib,json,math
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R,Slerp
from gait import read,save,acc,nm,rot_between,ik,matnodes,stride_at

def main():
 ap=argparse.ArgumentParser();ap.add_argument('optimized');ap.add_argument('raw');ap.add_argument('out');ap.add_argument('--period',type=float,default=1.8);ap.add_argument('--travel',type=float,default=2.5);ap.add_argument('--lift',type=float,default=.65);ap.add_argument('--duty',type=float,default=.76);ap.add_argument('--fps',type=int,default=60);ap.add_argument('--probe',action='store_true');args=ap.parse_args()
 if not .75<=args.duty<.85 or args.period<=0 or args.travel<=0 or args.lift<=0 or args.fps<24:raise ValueError('invalid gait')
 j,bb=read(args.optimized);raw,b=read(args.raw);nodes=j['nodes'];assert nodes==raw['nodes'];assert j['skins']==raw['skins']
 rest,pa=matnodes(nodes);names={n['name']:i for i,n in enumerate(nodes)};root=j['scenes'][j.get('scene',0)]['nodes'][0];chest=names['Chest'];skin=raw['skins'][0];joints=np.array(skin['joints']);ib=acc(raw,b,skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 P=[];J=[];W=[];meshids=[];edges=[];off=0
 for mi,mesh in enumerate(raw['meshes']):
  for primitive in mesh['primitives']:
   a=primitive['attributes'];p=acc(raw,b,a['POSITION']);P.append(p);J.append(acc(raw,b,a['JOINTS_0']));w=acc(raw,b,a['WEIGHTS_0']);W.append(w.astype(float)/(np.iinfo(w.dtype).max if w.dtype.kind in 'ui' else 1));meshids.extend([mi]*len(p))
   if mesh.get('name')=='Sail':
    tri=acc(raw,b,primitive['indices']).reshape(-1,3)+off;edges.append(np.unique(np.sort(np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]),axis=1),axis=0))
   off+=len(p)
 P=np.concatenate(P);J=np.concatenate(J);W=np.concatenate(W);W/=W.sum(1,keepdims=True);P4=np.column_stack([P,np.ones(len(P))]);meshids=np.array(meshids);edges=np.concatenate(edges);edge0=np.linalg.norm(P[edges[:,1]]-P[edges[:,0]],axis=1);emask=edge0>.025;edges=edges[emask];edge0=edge0[emask]
 pos=lambda i:rest[i][:3,3]
 rr=lambda i:R.from_matrix(rest[i][:3,:3])
 # Actual rigid hind claw and wing claw vertex anchors.
 legs={};feet=[]
 for side,sign in [('L',-1),('R',1)]:
  a,k,c,f=[names[x+side] for x in ['Haunch','Tibia','Hock','Claws']]
  distal={c,f,*[i for name,i in names.items() if name.startswith('Digit'+side)]};ids=np.where(np.sum(W*np.isin(joints[J],list(distal)),axis=1)>.99999)[0];low=ids[np.argmin(P[ids,1])];floor=float(P[low,1]);feet.append(floor);legs[side]=(a,k,c,low,floor)
 ground=-min(feet)-.38
 wings={}
 for side,sign in [('L',-1),('R',1)]:
  a,k,c,spur=[names[x+side] for x in ['Humerus','Radius','Carpus','Spur']]
  ids=np.where(np.sum(W*(joints[J]==c),axis=1)>.99999)[0]
  delta=R.from_euler('x',-75,degrees=True);offset=delta.apply(P[ids]-pos(c));low=ids[np.argmin(offset[:,1])];lowest=offset[np.argmin(offset[:,1])]
  # Scale stance to each skeleton: tucked forelimbs, sternum between claw supports.
  anchor=np.array([sign*(abs(pos(a)[0])+2.3),0.,pos(a)[2]-3.0])
  wings[side]=(a,k,c,spur,low,lowest,anchor,delta)
 duration=args.period;N=round(duration*args.fps);times=np.linspace(0,duration,N+1)
 trackids={chest,*[i for name,i in names.items() if name.startswith(('Tail','Neck')) and name[-1].isdigit()]}
 for a,k,c,_,_ in legs.values():trackids.update([a,k,c])
 for side,(a,k,c,spur,*_) in wings.items():
  trackids.update([a,k,c,spur]);trackids.update([names['Digit'+str(d)+s+side] for d in range(1,5) for s in 'ABC'])
 tracks={i:[] for i in sorted(trackids)};trans_chest=[];roots_in=[];roots_move=[];contact=[];maxreach=0;maxpen=0;maxerr=0;maxslip=0;mins=[];strain=[];spans=[]
 def motion(s):
  nonlocal maxreach
  bob=.085*(1-math.cos(4*math.pi*s));sway=.045*math.sin(2*math.pi*s)
  rootp=np.array([0.,ground,0.]);chestp=np.array([sway,bob,0.]);cr=R.from_euler('z',.009*math.sin(2*math.pi*s))*rr(chest)
  rots={chest:cr.as_quat()};tr={root:rootp,chest:chestp};pose,_=matnodes(nodes,tr,rots);contacts=[]
  for side,sign,phase in [('L',-1,0.),('R',1,.5)]:
   a,k,c,low,floor=legs[side];p=(s+phase)%1;dz,dy,stance=stride_at(p,args.duty,args.travel,args.lift)
   hip=pose[a][:3,3];target=pos(c)+np.array([0.,-floor+dy,dz]);l1=np.linalg.norm(pos(k)-pos(a));l2=np.linalg.norm(pos(c)-pos(k));knee=ik(hip,target,hip+pos(k)-pos(a),l1,l2)
   ar=rot_between(pos(k)-pos(a),knee-hip)*rr(a);kr=rot_between(pos(c)-pos(k),target-knee)*rr(k);hr=rr(c)
   rots[a]=(cr.inv()*ar).as_quat();rots[k]=(ar.inv()*kr).as_quat();rots[c]=(kr.inv()*hr).as_quat();contacts.append(('hind'+side,phase,stance,low,P[low]+[0.,-floor+dy,dz]));maxreach=max(maxreach,np.linalg.norm(target-hip)/(l1+l2))
  for side,sign,phase in [('L',-1,.75),('R',1,.25)]:
   a,k,c,spur,low,lowest,anchor,delta=wings[side];p=(s+phase)%1;dz,dy,stance=stride_at(p,args.duty,args.travel,args.lift*.85)
   shoulder=pose[a][:3,3];wanted=anchor+np.array([0.,dy,dz]);wrist=wanted-lowest
   l1=np.linalg.norm(pos(k)-pos(a));l2=np.linalg.norm(pos(c)-pos(k))
   # Elbow flexes back/out; wing claw orientation is fixed relative to floor.
   elbow=ik(shoulder,wrist,shoulder+np.array([sign*3.,2.1,6.]),l1,l2);ar=rot_between(pos(k)-pos(a),elbow-shoulder)*rr(a);kr=rot_between(pos(c)-pos(k),wrist-elbow)*rr(k);hr=delta*rr(c)
   rots[a]=(cr.inv()*ar).as_quat();rots[k]=(ar.inv()*kr).as_quat();rots[c]=(kr.inv()*hr).as_quat();maxreach=max(maxreach,np.linalg.norm(wrist-shoulder)/(l1+l2))
   # Fold the four fingers into a swept, elevated fan; each phalanx keeps its original length.
   for d in range(1,5):
    aa,bb,cc=[names['Digit'+str(d)+ss+side] for ss in 'ABC'];fan=(d-1)/3
    dv=np.array([sign*(.67-.52*fan),.58-.20*fan,.88+.20*fan]);ev=np.array([sign*(.48-.38*fan),.42-.16*fan,1.])
    aaR=rot_between(pos(bb)-pos(aa),dv)*rr(aa);bbR=rot_between(pos(cc)-pos(bb),ev)*rr(bb);ccR=bbR*rr(bb).inv()*rr(cc)
    rots[aa]=(hr.inv()*aaR).as_quat();rots[bb]=(aaR.inv()*bbR).as_quat();rots[cc]=(bbR.inv()*ccR).as_quat()
   sr=rot_between(np.array([sign*.6,-1.,7.]),np.array([sign*.2,.65,1.]))*rr(spur);rots[spur]=(ar.inv()*sr).as_quat()
   contacts.append(('wing'+side,phase,stance,low,wanted))
  for name,i in names.items():
   if i not in tracks or not name.startswith(('Tail','Neck')):continue
   order=int(''.join(filter(str.isdigit,name)));amp=.010 if name.startswith('Tail') else .004
   base=R.from_quat(nodes[i].get('rotation',[0,0,0,1]));rots[i]=(base*R.from_euler('z',amp*math.sin(2*math.pi*s-order*.34))).as_quat()
  return tr,rots,contacts
 def skinpose(tr,rots):
  pose,_=matnodes(nodes,tr,rots);mat=np.stack([pose[i] for i in joints])@ib
  return np.sum(np.einsum('nkij,nj->nki',mat[J],P4)*W[:,:,None],axis=1)[:,:3]
 # Probe all geometry at a representative stance and sample skin deformation.
 if args.probe:
  for s in [0.,.25,.5,.75]:
   tr,rots,c=motion(s);v=skinpose(tr,rots);print('phase',s,'minY',v[:,1].min(),'by mesh',[(raw['meshes'][i]['name'],float(v[meshids==i,1].min())) for i in np.unique(meshids)],'span',v[:,0].ptp() if hasattr(v[:,0],'ptp') and np.__version__[0]=='1' else np.ptp(v[:,0]),'contacts',[(a,np.linalg.norm(v[i]-want)) for a,_,_,i,want in c]);ratio=np.linalg.norm(v[edges[:,1]]-v[edges[:,0]],axis=1)/edge0;print('edge quantiles',np.quantile(ratio,[0,.01,.05,.5,.95,.99,1]))
  return
 for t in times:
  s=t/duration;tr,rots,c=motion(s);roots_in.append(tr[root]);roots_move.append(tr[root]+[0.,0.,-args.travel*s]);trans_chest.append(tr[chest])
  for i in tracks:tracks[i].append(rots[i])
 for i,q in tracks.items():
  for k in range(1,len(q)):
   if np.dot(q[k],q[k-1])<0:q[k]=-q[k]
  q[-1]=q[0].copy()
 trans_chest[-1]=trans_chest[0].copy();interp={i:Slerp(times,R.from_quat(np.asarray(q,dtype=np.float32))) for i,q in tracks.items()}
 anchors={};min_support=4
 # Entire mesh ground check at every interpolated pose; membrane edge strain check at 9 subphases.
 for fi in range(N*2+1):
  t=min(duration,duration*fi/(N*2));s=t/duration;k=min(N-1,int(s*N));u=s*N-k
  pc=np.asarray(trans_chest[k],dtype=np.float32)*(1-u)+np.asarray(trans_chest[k+1],dtype=np.float32)*u
  tr={root:np.asarray(roots_in[0],dtype=np.float32),chest:pc};qq={i:f(t).as_quat() for i,f in interp.items()};v=skinpose(tr,qq);_,_,contacts=motion(s)
  maxpen=max(maxpen,max(0.,-float(v[:,1].min())));min_support=min(min_support,sum(c[2] for c in contacts))
  for name,phase,stance,i,want in contacts:
   maxerr=max(maxerr,float(np.linalg.norm(v[i]-want)))
   if stance:
    w=v[i]+[0.,0.,-args.travel*s];key=(name,math.floor(s+phase));anchors.setdefault(key,w);maxslip=max(maxslip,float(np.linalg.norm(w-anchors[key])))
  if fi%max(1,N//4)==0 or fi==N*2:
   ratio=np.linalg.norm(v[edges[:,1]]-v[edges[:,0]],axis=1)/edge0;strain.append(np.quantile(ratio,[.01,.05,.5,.95,.99,1]).tolist());spans.append(float(np.ptp(v[:,0])))
 if maxerr>.025 or maxpen>.018 or maxslip>.015 or min_support<3:raise ValueError(f'Contact/ground gate failed: {maxerr=} {maxpen=} {maxslip=} {min_support=}')
 out=bytearray(bb[:j['buffers'][0]['byteLength']]);orig=bytes(out)
 def add(x,typ):
  x=np.asarray(x,dtype='<f4');out.extend(b'\0'*(-len(out)%4));off=len(out);out.extend(x.tobytes());v=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':x.nbytes});a={'bufferView':v,'componentType':5126,'count':len(x),'type':typ}
  if typ=='SCALAR':a.update(min=[float(x.min())],max=[float(x.max())])
  j['accessors'].append(a);return len(j['accessors'])-1
 ti=add(times,'SCALAR');outputs=[(chest,'translation',add(trans_chest,'VEC3'))]+[(i,'rotation',add(q,'VEC4')) for i,q in tracks.items()];ri=add(roots_in,'VEC3');rm=add(roots_move,'VEC3')
 def clip(name,rootout):
  pairs=outputs+[(root,'translation',rootout)];return {'name':name,'samplers':[{'input':ti,'output':o,'interpolation':'LINEAR'} for i,p,o in pairs],'channels':[{'sampler':k,'target':{'node':i,'path':p}} for k,(i,p,o) in enumerate(pairs)],'extras':{'cycleSeconds':duration,'strideTravelMeters':args.travel,'dutyFactor':args.duty,'rootMotion':name.endswith('RootMotion'),'scope':'folded wing contact candidate; no dynamic balance validation'}}
 assert orig==bytes(out[:len(orig)]);j['animations']=j.get('animations',[])+[clip('QuadWalk_InPlace',ri),clip('QuadWalk_RootMotion',rm)];j['buffers'][0]['byteLength']=len(out);save(args.out,j,bytes(out))
 meta={'model':Path(args.out).name,'status':'four-point kinematic candidate; membrane strain measured, self collision/dynamic balance not accepted','clips':['QuadWalk_InPlace','QuadWalk_RootMotion'],'keys':N+1,'interpolated_samples':N*2+1,'period':duration,'travel':args.travel,'duty':args.duty,'min_support_count':min_support,'max_contact_error_m':maxerr,'max_stance_slip_m':maxslip,'max_full_mesh_ground_penetration_m':maxpen,'max_reach_ratio':maxreach,'wing_span_rest':float(np.ptp(P[:,0])),'wing_span_folded_max':max(spans),'membrane_edge_ratio_quantiles_1_5_50_95_99_100':strain,'input_binary_preserved':True,'source_sha256':hashlib.sha256(Path(args.optimized).read_bytes()).hexdigest(),'output_sha256':hashlib.sha256(Path(args.out).read_bytes()).hexdigest()}
 Path(args.out).with_suffix('.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta))
if __name__=='__main__':main()
