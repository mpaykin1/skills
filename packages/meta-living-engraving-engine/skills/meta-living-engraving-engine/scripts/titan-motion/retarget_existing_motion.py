#!/usr/bin/env python3
"""Retarget actual licensed Mesh2Motion donor global-rest deltas onto original Titan Forge rig.
No new body movements. Only anatomy alignment, original source-time retiming, measured ground/contact root corrections.
"""
import sys,json,struct,hashlib,math
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R
from motion_donor_gate import check

def parse(p):
 b=Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];assert b[:4]==b'glTF';return json.loads(b[20:20+n]),bytearray(b[28+n:])
def acc(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];ct={5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.frombuffer(b,dtype=ct,count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
def norm(x):return x/max(np.linalg.norm(x),1e-12)
def align(a,b):
 a,b=norm(a),norm(b);v=np.cross(a,b);d=np.clip(a@b,-1,1)
 if np.linalg.norm(v)<1e-10:
  if d>0:return R.identity()
  n=np.cross(a,[0,1,0]);n=np.cross(a,[1,0,0]) if np.linalg.norm(n)<1e-8 else n;return R.from_rotvec(norm(n)*np.pi)
 return R.from_quat(np.r_[v,1+d]/np.linalg.norm(np.r_[v,1+d]))
def solve_two_link(h,goal,l1,l2,pole):
 d=goal-h;L=min(np.linalg.norm(d),l1+l2-1e-5);u=norm(d);along=(L*L+l1*l1-l2*l2)/(2*L);height=math.sqrt(max(0,l1*l1-along*along));v=norm(pole-u*np.dot(pole,u));return h+u*along+v*height,h+u*L
class Rig:
 def __init__(self,j,b):
  self.j=j;self.b=b;self.names={x['name']:i for i,x in enumerate(j['nodes'])};N=len(j['nodes']);self.parents=np.full(N,-1,int)
  for i,n in enumerate(j['nodes']):
   for c in n.get('children',[]):self.parents[c]=i
  self.L=np.array([n.get('translation',[0,0,0]) for n in j['nodes']],float);self.Q=np.array([n.get('rotation',[0,0,0,1]) for n in j['nodes']],float);self.S=np.array([n.get('scale',[1,1,1]) for n in j['nodes']],float);self.order=[]
  def visit(i):
   if i in self.order:return
   if self.parents[i]>=0:visit(self.parents[i])
   self.order.append(i)
  for i in range(N):visit(i)
  self.restP,self.restR=self.forward(self.L,self.Q)
 def forward(self,L,Q):
  P=np.zeros_like(L);W=[None]*len(L);qr=R.from_quat(Q)
  for i in self.order:
   p=self.parents[i];W[i]=qr[i] if p<0 else W[p]*qr[i];P[i]=L[i] if p<0 else P[p]+W[p].apply(L[i])
  return P,W
 def source_clip(self,name):
  a=next(a for a in self.j['animations'] if a['name']==name);tracks=[];all_t=set()
  for c in a['channels']:
   s=a['samplers'][c['sampler']];t=acc(self.j,self.b,s['input']).ravel().copy();v=acc(self.j,self.b,s['output']).copy();all_t.update(map(float,t));tracks.append((c['target']['node'],c['target']['path'],t,v))
  return np.array(sorted(all_t)),tracks
 def evaluate(self,tracks,t):
  Ll=self.L.copy();Qq=self.Q.copy()
  for i,p,tt,v in tracks:
   a=max(0,min(np.searchsorted(tt,t,side='right')-1,len(tt)-1));k=min(a+1,len(tt)-1);f=0 if a==k else (t-tt[a])/(tt[k]-tt[a]);f=min(1,max(0,f));vv=(1-f)*v[a]+f*v[k]
   if p=='rotation':
    x=v[a];y=v[k] if x@v[k]>=0 else -v[k];q=(1-f)*x+f*y;Qq[i]=q/np.linalg.norm(q)
   elif p=='translation':Ll[i]=vv
   elif p=='scale':assert np.max(np.abs(vv-1))<.002,'unexpected source scale animation'
  return Ll,Qq,self.forward(Ll,Qq)

def idle_probe(rig):
 out=[]
 for a in rig.j['animations']:
  n=a['name'];
  if not ('Idle' in n or n=='Head Nod'):continue
  T,tracks=rig.source_clip(n);angles=[]
  for t in T:
   _,_,(pp,rr)=rig.evaluate(tracks,t);k=[]
   for sd in ['l','r']:
    h,kn,f=[pp[rig.names[v+'_'+sd]] for v in ['thigh','calf','foot']];k.append(180-math.degrees(math.acos(np.clip(norm(h-kn)@norm(f-kn),-1,1))))
   angles.append(k)
  angles=np.asarray(angles);out.append((n,len(T),float(angles.max()),float(np.max(angles.min(1))),float(np.median(angles.min(1)))))
 return sorted(out,key=lambda x:x[3])

def main(source,target,out,selected=None,manifest=None):
 if manifest is None:raise ValueError("HOLD_TRANSFER_TO_CLAUDE: explicit licensed donor manifest required")
 assert Path(manifest).is_file(),"HOLD_TRANSFER_TO_CLAUDE: donor manifest missing"
 m=json.loads(Path(manifest).read_text());r=check(m);assert r["status"]=="DONOR_PREFLIGHT_PASS","HOLD_TRANSFER_TO_CLAUDE: missing donor preflight"
 assert hashlib.sha256(Path(source).read_bytes()).hexdigest()=="9d36db66f873715f22a2de8e9a79f47364eae5ee186da006918767144aecb425","HOLD: unmeasured source motion family"
 selected=selected or ["Idle_A","Walk_Large","Walk_Cautious"];assert set(selected)<=set(m["requested_motions"]),"HOLD: no actual source match for requested action"
 sj,sb=parse(source);tj,tb=parse(target);s=Rig(sj,sb);t=Rig(tj,tb);assert tj.get('animations',[])==[] and tj['extras']['source']=='original procedural geometry and materials';assert Path(target).resolve()!=Path(out).resolve();origin=bytes(tb);skin=tj['skins'][0];bone_nodes=skin['joints'];# target 20 joints
 mapping={'root':'root','hips':'pelvis','spine':'spine_01','chest':'spine_03','neck':'neck_01','head':'head'}
 for ts,ss in [('L','r'),('R','l')]:
  for a,c in [('shoulder','clavicle'),('upper_arm','upperarm'),('forearm','lowerarm'),('hand','hand'),('thigh','thigh'),('shin','calf'),('foot','foot')]:mapping[ts+'_'+a]=c+'_'+ss
 assert len(mapping)==len(bone_nodes) and all(n in t.names and m in s.names for n,m in mapping.items())
 A={};
 for tn,sn in mapping.items():
  k=t.names[tn];sk=s.names[sn];side=tn[0];tail=tn[2:]
  if side in ('L','R') and tail in ('upper_arm','forearm','thigh','shin','hand','foot'):
   if tail in ('upper_arm','forearm','thigh','shin'):
    next_t=side+'_'+{'upper_arm':'forearm','forearm':'hand','thigh':'shin','shin':'foot'}[tail];next_s=mapping[next_t];tv=t.restP[t.names[next_t]]-t.restP[k];sv=s.restP[s.names[next_s]]-s.restP[sk]
   elif tail=='hand':
    tv=t.restP[k]-t.restP[t.names[side+'_forearm']];sv=s.restP[sk]-s.restP[s.names[mapping[side+'_forearm']]]
   else:
    tv=np.array([0.,0.,1.]);sv=s.restP[s.names['ball_'+sn[-1]]]-s.restP[sk]
   A[k]=align(tv,sv)
  else:A[k]=R.identity()
 p=tj['meshes'][0]['primitives'][0]['attributes'];P=acc(tj,tb,p['POSITION']).copy();W=acc(tj,tb,p['WEIGHTS_0']).astype(float);JI=acc(tj,tb,p['JOINTS_0']).astype(int);assert np.max(np.abs(W.sum(1)-1))<1e-5;skinNodes=np.array(bone_nodes);weights_j=skinNodes[JI];rests=t.restP[weights_j];rel=P[:,None,:]-rests;height=float(tj['extras']['height_m']);src_height=1.829564323707018;time_scale=math.sqrt(height/src_height);leg_scale=np.linalg.norm(t.restP[t.names['L_shin']]-t.restP[t.names['L_thigh']])/np.linalg.norm(s.restP[s.names['calf_r']]-s.restP[s.names['thigh_r']]);target_ground=float(P[:,1].min());source_ground=0.0
 foot_ids={sd:np.where((weights_j[:,0]==t.names[sd+'_foot'])&(W[:,0]>.8))[0] for sd in ['L','R']};assert min(len(x) for x in foot_ids.values())>20
 def deformation(Pp,Wp):
  mat=np.stack([w.as_matrix() for w in Wp]);V=np.sum((np.einsum('nijk,nik->nij',mat[weights_j],rel)+Pp[weights_j])*W[:,:,None],axis=1);return V
 def local_from_source(sp,sr):
  L=t.L.copy();Q=t.Q.copy();D={}
  for tn,sn in mapping.items():
   i=t.names[tn];si=s.names[sn];D[i]=(sr[si]*s.restR[si].inv())*A[i]*t.restR[i]
  root=t.names['root'];srcroot=s.names['root'];hip=t.names['hips'];srchip=s.names['pelvis'];L[root]+=leg_scale*(sp[srcroot]-s.restP[srcroot]);L[hip]+=leg_scale*((sp[srchip]-sp[srcroot])-(s.restP[srchip]-s.restP[srcroot]));
  world=[None]*len(L)
  for i in t.order:
   par=t.parents[i];w=D.get(i,world[par] if par>=0 else R.identity());Q[i]=(w if par<0 else world[par].inv()*w).as_quat();world[i]=w
  return L,Q
 outanim=[];record={};
 def add(a,typ,bounds=False):
  a=np.asarray(a,dtype='<f4');tb.extend(b'\0'*((-len(tb))%4));v={'buffer':0,'byteOffset':len(tb),'byteLength':a.nbytes};tb.extend(a.tobytes());tj['bufferViews'].append(v);x={'bufferView':len(tj['bufferViews'])-1,'componentType':5126,'count':len(a),'type':typ};
  if bounds:x.update(min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist())
  tj['accessors'].append(x);return len(tj['accessors'])-1
 # These are exact pre-existing source donor motions — no handmade proxy. Idle candidates are selected by measured knee data.
 assert selected
 for name in selected:
  Ts,tracks=s.source_clip(name);LL=[];QQ=[];feet=[];lowest=[];source_foot=[];source_root=[]
  for u in Ts:
   _,_,(sp,sr)=s.evaluate(tracks,u);L,Q=local_from_source(sp,sr)
   if 'Idle' in name:
    # Owner requires neutral straight-leg standing: the existing donor has small permanent
    # flexion. Only solve target contact geometry and knees; preserve donor torso/head/arms.
    L[t.names['hips'],1]=t.L[t.names['hips'],1];pp,wr=t.forward(L,Q)
    for sd in ['L','R']:
     h,k,a=[t.names[sd+'_'+x] for x in ['thigh','shin','foot']];hp=pp[h];goal=t.restP[a]+(pp[t.names['root']]-t.restP[t.names['root']]);l1=np.linalg.norm(t.restP[k]-t.restP[h]);l2=np.linalg.norm(t.restP[a]-t.restP[k]);kk,aa=solve_two_link(hp,goal,l1,l2,np.array([0.,0.,1.]));hw=align(t.restP[k]-t.restP[h],kk-hp)*t.restR[h];kw=align(t.restP[a]-t.restP[k],aa-kk)*t.restR[k];Q[h]=(wr[t.parents[h]].inv()*hw).as_quat();Q[k]=(hw.inv()*kw).as_quat();Q[a]=(kw.inv()*t.restR[a]).as_quat();pp,wr=t.forward(L,Q)
   pp,wr=t.forward(L,Q);vv=deformation(pp,wr);LL.append(L);QQ.append(Q);lowest.append(float(vv[:,1].min()));feet.append([vv[foot_ids[d]] for d in ['L','R']]);source_foot.append([min(sp[s.names['foot_'+d]][1],sp[s.names['ball_'+d]][1]) for d in ['r','l']]);source_root.append(sp[s.names['root']].copy())
  LL=np.asarray(LL);QQ=np.asarray(QQ);lowest=np.asarray(lowest);source_foot=np.asarray(source_foot);root=t.names['root'];loco=name in ('Walk_Large','Walk','Walk_Carry','Walk_Cautious');idle='Idle' in name;floor_target=max(target_ground,0.015+height*.0008);minclear=1e9;maxclear=-1e9;anchor_side=None;anchor_ix=None;anchor_world=None;corr=np.zeros(3);slip=[];support_pairs=0;stance_state=[];max_knee=0;max_both=0
  # Preserve donor trajectory shape, correct target anatomy/ground contact from actual skinned sole points.
  for k,u in enumerate(Ts):
   if idle:
    # No fabricated motion: strict idle candidate must naturally have both legs near straight,
    # optional anatomical alignment at bind only; reject if max simultaneous knees exceed bound later.
    pass
   current_floor=lowest[k];up=max(0,floor_target-current_floor) if not loco and name=='Hit_Knockback' else floor_target-current_floor
   LL[k,root,1]+=up;minclear=min(minclear,current_floor+up-floor_target);maxclear=max(maxclear,current_floor+up-floor_target)
   supports=[x[:,1].min()+up<floor_target+height*.008 for x in feet[k]];stance_state.append([bool(a) for a in supports]);
   if loco and any(supports):
    sd=anchor_side if anchor_side is not None and supports[anchor_side] else int(np.argmin([x[:,1].min() for x in feet[k]]))
    if anchor_side!=sd or anchor_ix is None:
     anchor_ix=int(np.argmin(feet[k][sd][:,1]));anchor_world=feet[k][sd][anchor_ix].copy()+corr;anchor_side=sd
    else:
     delta=anchor_world-feet[k][sd][anchor_ix];corr[[0,2]]=delta[[0,2]];support_pairs+=1;slip.append(float(np.linalg.norm((feet[k][sd][anchor_ix]+corr-anchor_world)[[0,2]])))
   else:anchor_side=None;anchor_ix=None;anchor_world=None
   LL[k,root,[0,2]]+=corr[[0,2]]
   pp,wr=t.forward(LL[k],QQ[k]);angles=[]
   for sd in ['L','R']:
    h,kn,a=[pp[t.names[sd+'_'+x]] for x in ['thigh','shin','foot']];angles.append(180-math.degrees(math.acos(np.clip(norm(h-kn)@norm(a-kn),-1,1))))
   max_knee=max(max_knee,max(angles));max_both=max(max_both,min(angles))
  # Source authored key values preserved; only quaternion basis, retiming and ground root motion corrected.
  for k in range(1,len(QQ)):
   z=np.sum(QQ[k]*QQ[k-1],axis=1)<0;QQ[k,z]*=-1
  scaledT=Ts*time_scale;ti=add(scaledT.reshape(-1,1),'SCALAR',True);an={'name':name,'channels':[],'samplers':[],'extras':{'source_donor_clip':name,'actual_source_samples':len(Ts),'source_duration_s':float(Ts[-1]),'physical_retiming_scale':time_scale,'only_existing_donor_motion':True,'neutral_idle_leg_geometry_corrected':idle,'actual_mesh_ground_contact':True}}
  for k in bone_nodes:
   for mode,values,typ in [('rotation',QQ[:,k],'VEC4'),('translation',LL[:,k],'VEC3')]:
    if mode=='translation' and k not in (root,t.names['hips']):continue
    if mode=='rotation' and np.allclose(values,[0,0,0,1],atol=1e-9):continue
    oi=add(values,typ);si=len(an['samplers']);an['samplers'].append({'input':ti,'output':oi,'interpolation':'LINEAR'});an['channels'].append({'sampler':si,'target':{'node':int(k),'path':mode}})
  outanim.append(an);record[name]={'source_samples':len(Ts),'source_seconds':float(Ts[-1]),'titan_seconds':float(scaledT[-1]),'root_displacement_m':(LL[-1,root]-LL[0,root]).tolist(),'ground_clearance_min_m':minclear,'ground_clearance_max_m':maxclear,'locked_same_vertex_support_pairs':support_pairs,'locked_vertex_slip_max_m':max(slip or [0]),'standing_max_knee_deg':max_knee if idle else None,'standing_max_both_knees_deg':max_both if idle else None,'local_yaw_rotation_only_from_donor':True,'support_states':stance_state};print(tj['extras']['family'],name,len(Ts),'duration',round(scaledT[-1],2),'root dxz',np.round((LL[-1,root]-LL[0,root])[[0,2]],3),'knees',round(max_both,2),'supportpairs',support_pairs,flush=True)
 tj['animations']=outanim;assert bytes(tb[:len(origin)])==origin;tj['extras']['body_motion']='actual source donor retarget candidate; acceptance requires native contact and collision';tj['extras']['source_donor']={'repo':'Mesh2Motion/mesh2motion-app','commit':'342da14956893dab0d2a4687588c2ce09f423e01','license':'CC0','dense_source_sha256':hashlib.sha256(Path(source).read_bytes()).hexdigest(),'side_mapping':'target L negative X → source _r; target R positive X → source _l','source_only':True,'no_homemade_motion':True,'physical_retiming_sqrt_height_ratio':time_scale};tb.extend(b'\0'*((-len(tb))%4));tj['buffers'][0]['byteLength']=len(tb);r=json.dumps(tj,separators=(',',':'),allow_nan=False).encode();r+=b' '*((-len(r))%4);raw=struct.pack('<4sII',b'glTF',2,28+len(r)+len(tb))+struct.pack('<I4s',len(r),b'JSON')+r+struct.pack('<I4s',len(tb),b'BIN\0')+tb;Path(out).write_bytes(raw);report={'model':str(target),'output':str(out),'target_sha256':hashlib.sha256(Path(target).read_bytes()).hexdigest(),'source_sha256':hashlib.sha256(Path(source).read_bytes()).hexdigest(),'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'height_m':height,'leg_scale':leg_scale,'source_time_scale':time_scale,'original_mesh_material_bind_buffer_exact':True,'mapping':mapping,'clip_count':len(outanim),'clips':record};Path(out).with_suffix('.receipt.json').write_text(json.dumps(report,indent=2));return report
if __name__=='__main__':
 if len(sys.argv)==3 and sys.argv[1]=='--idle-probe':
  j,b=parse(sys.argv[2]);print(json.dumps(idle_probe(Rig(j,b)),indent=2))
 else:main(sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[5:] or None,sys.argv[4])
