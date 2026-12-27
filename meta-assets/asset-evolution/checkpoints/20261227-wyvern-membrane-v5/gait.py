"""Generate a grounded hind-leg contact cycle for Tailfin-derived wyverns.
No geometry is rewritten. Input: existing optimized GLB, matching raw GLB.
CPU: numpy + scipy. Outputs in-place and root-motion glTF clips."""
import argparse,hashlib,json,math,struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp
def read(p):
 b=Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
def save(p,j,b):
 a=json.dumps(j,separators=(',',':')).encode();a+=b' '*(-len(a)%4);b+=b'\0'*(-len(b)%4);Path(p).write_bytes(b'glTF'+struct.pack('<IIII',2,28+len(a)+len(b),len(a),0x4e4f534a)+a+struct.pack('<II',len(b),0x004e4942)+b)
def acc(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];dt=np.dtype(d);return np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*dt.itemsize),dt.itemsize)).copy()
def nm(v):
 return v/np.linalg.norm(v)
def rot_between(a,b):
 a,b=nm(a),nm(b);c=np.cross(a,b);s=np.linalg.norm(c);dot=np.dot(a,b)
 if s<1e-10:
  if dot>0:return R.identity()
  return R.from_rotvec(nm(np.cross(a,[1,0,0] if abs(a[0])<.9 else [0,1,0]))*np.pi)
 return R.from_rotvec(c/s*np.arctan2(s,dot))
def ik(a,c,k0,l1,l2):
 d=c-a;L=np.linalg.norm(d)
 if not abs(l1-l2)+1e-6<L<l1+l2-1e-6:raise ValueError('Unreachable foot target: '+str(L))
 u=d/L;v=k0-a;v=nm(v-u*np.dot(v,u));h=(l1*l1-l2*l2+L*L)/(2*L);return a+u*h+v*np.sqrt(max(0,l1*l1-h*h))
def matnodes(nodes,trans={},rots={}):
 out={};parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
 def calc(i):
  if i not in out:
   n=nodes[i];q=np.eye(4);q[:3,:3]=R.from_quat(rots.get(i,n.get('rotation',[0,0,0,1]))).as_matrix()*n.get('scale',[1,1,1]);q[:3,3]=trans.get(i,n.get('translation',[0,0,0]));out[i]=calc(parents[i])@q if i in parents else q
  return out[i]
 for i in range(len(nodes)):calc(i)
 return out,parents
def stride_at(phase,duty,travel,lift):
 st=travel*duty
 if phase<duty:return -st/2+travel*phase,0.,True
 u=(phase-duty)/(1-duty);u2=u*u;u3=u2*u; v=travel*(1-duty)
 z=(2*u3-3*u2+1)*st/2+(u3-2*u2+u)*v-(-2*u3+3*u2)*st/2+(u3-u2)*v
 return z,lift*math.sin(math.pi*u)**2,False
def main():
 ap=argparse.ArgumentParser();ap.add_argument('optimized');ap.add_argument('raw');ap.add_argument('out');ap.add_argument('--period',type=float,default=1.6);ap.add_argument('--travel',type=float,default=2.5);ap.add_argument('--lift',type=float,default=.56);ap.add_argument('--duty',type=float,default=.64);ap.add_argument('--fps',type=int,default=60);args=ap.parse_args()
 if not .5<args.duty<.85 or args.period<=0 or args.travel<=0 or args.lift<=0 or args.fps<24:raise ValueError('invalid gait')
 j,bb=read(args.optimized);raw,b=read(args.raw);nodes=j['nodes'];assert nodes==raw['nodes'];assert j['skins']==raw['skins'];rest,pa=matnodes(nodes);names={n['name']:i for i,n in enumerate(nodes)};root=j['scenes'][j.get('scene',0)]['nodes'][0];chest=names['Chest'];skin=raw['skins'][0];joints=np.array(skin['joints']);ib=acc(raw,b,skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 # Collect actual skin vertices from matching uncompressed model.
 points=[];js=[];ws=[]
 for mesh in raw['meshes']:
  for p in mesh['primitives']:
   a=p['attributes'];points.append(acc(raw,b,a['POSITION']));js.append(acc(raw,b,a['JOINTS_0']));w=acc(raw,b,a['WEIGHTS_0']);w=w.astype(float)/(np.iinfo(w.dtype).max if w.dtype.kind in 'ui' else 1);ws.append(w)
 P=np.concatenate(points);J=np.concatenate(js);W=np.concatenate(ws);W/=W.sum(1,keepdims=True);P4=np.column_stack([P,np.ones(len(P))])
 sides={};contact_min=[]
 for side in 'LR':
  a,k,c,f=[names[x+side] for x in ['Haunch','Tibia','Hock','Claws']]
  distal={c,f,*[i for name,i in names.items() if name.startswith('Digit'+side)]};mask=np.sum(W*np.isin(joints[J],list(distal)),axis=1)>.99999
  ids=np.where(mask)[0];lowest=ids[np.argmin(P[ids,1])];floor=float(P[lowest,1])
  # contact reference is an actual low vertex, not a bone endpoint.
  contact_min.append(floor);sides[side]=(a,k,c,f,lowest,floor)
 ground=-min(contact_min)-.38
 duration=args.period;N=round(duration*args.fps);times=np.linspace(0,duration,N+1);duty=args.duty;travel=args.travel
 # Chest bob and weight transfer, wing tips stay spread. Tail/neck use subtle secondary waves.
 phases=[0.,.5];tracks={chest:[],**{i:[] for a,k,c,f,_,_ in sides.values() for i in (a,k,c)},**{i:[] for name,i in names.items() if name.startswith(('Tail','Neck')) and name[-1].isdigit()}}
 trans_chest=[];roots_in=[];roots_move=[];support=[];foot_errors=[];min_y=[];reaches=[];max_pen=0.
 # For ground penetration check all actual vertices in each hind foot and sample whole body low-lying points.
 footmask=np.zeros(len(P),dtype=bool)
 for side,(a,k,c,f,_,_) in sides.items():
  ids={a,k,c,f,*[i for n,i in names.items() if n.startswith('Digit'+side)]};footmask|=np.sum(W*np.isin(joints[J],list(ids)),axis=1)>.20
 checkids=np.where(footmask | (P[:,1]<-1.6))[0];cp=P4[checkids];cj=J[checkids];cw=W[checkids]
 # Make per-frame exact world poses and check actual skinned vertices with glTF matrices.
 for fi,t in enumerate(times):
  s=t/duration;bob=.11*(1-math.cos(4*math.pi*s));sway=.09*math.sin(2*math.pi*s)
  rootp=np.array([0.,ground,-travel*s]);local_root=np.array([0.,ground,0.])
  chestp=np.array([sway,bob,0.]);chestrot=R.from_euler('z',.013*math.sin(2*math.pi*s))*R.from_matrix(rest[chest][:3,:3])
  rots={chest:chestrot.as_quat()};tr={root:local_root,chest:chestp}
  pose,_=matnodes(nodes,tr,rots)
  for si,side in enumerate('LR'):
   a,k,c,f,low,floor=sides[side];p=(s+phases[si])%1;dz,dy,stance=stride_at(p,duty,travel,args.lift)
   a0,k0,c0=[rest[i][:3,3] for i in (a,k,c)];hip=pose[a][:3,3];target=c0+np.array([0.,-floor+dy,dz]);# world hock point, rest hock world orientation fixed
   knee=ik(hip,target,hip+(k0-a0),np.linalg.norm(k0-a0),np.linalg.norm(c0-k0));reaches.append(np.linalg.norm(target-hip)/(np.linalg.norm(k0-a0)+np.linalg.norm(c0-k0)))
   ar=rot_between(k0-a0,knee-hip)*R.from_matrix(rest[a][:3,:3]);kr=rot_between(c0-k0,target-knee)*R.from_matrix(rest[k][:3,:3]);cr=R.from_matrix(rest[c][:3,:3])
   rots[a]=(chestrot.inv()*ar).as_quat();rots[k]=(ar.inv()*kr).as_quat();rots[c]=(kr.inv()*cr).as_quat()
   support.append((fi,side,stance,dy,dz,low))
  for name,i in names.items():
   if i not in tracks or not name.startswith(('Tail','Neck')):continue
   order=int(''.join(filter(str.isdigit,name))); amp=.012 if name.startswith('Tail') else .006
   base=R.from_quat(nodes[i].get('rotation',[0,0,0,1]));rots[i]=(base*R.from_euler('z',amp*math.sin(2*math.pi*s-order*.34))).as_quat()
  for i in tracks:tracks[i].append(rots[i])
  roots_in.append(local_root);roots_move.append(rootp);trans_chest.append(chestp)
  pose,_=matnodes(nodes,tr,rots);mats=np.stack([pose[i] for i in joints])@ib
  # Exact contact sample; skin weight matrices map mesh coordinates into world.
  for frame,side,stance,dy,dz,low in support[-2:]:
   v=np.sum(np.einsum('kij,j->ki',mats[J[low]],P4[low])*W[low,:,None],axis=0)[:3]
   wanted=P[low]+[0.,-sides[side][-1]+dy,dz]
   err=float(np.linalg.norm(v-wanted));foot_errors.append(err);min_y.append(float(v[1]))
   if stance and err>.003:raise ValueError('contact error '+str(err))
  # Min Y for every vertex in selected ground-near/leg region; no masked contact point-only gate.
  y=np.sum(np.einsum('nkj,nj->nk',mats[cj,1,:],cp)*cw,axis=1);max_pen=max(max_pen,max(0.,-float(y.min())))
 # Keyframe quaternion signs and exact loop closure.
 for i,q in tracks.items():
  for k in range(1,len(q)):
   if np.dot(q[k],q[k-1])<0:q[k]=-q[k]
  q[-1]=q[0].copy()
 roots_in[-1]=roots_in[0].copy();trans_chest[-1]=trans_chest[0].copy()
 # Validate interpolation as well as keyed poses, using exported float32 precision.
 interp={i:Slerp(times,R.from_quat(np.asarray(q,dtype=np.float32))) for i,q in tracks.items()}
 mid_error=0.;mid_pen=0.;stance_slip=0.;anchors={}
 for fi in range(N*2+1):
  t=min(duration,duration*fi/(N*2));s=t/duration
  k=min(N-1,int(s*N));u=s*N-k
  pc=np.asarray(trans_chest[k],dtype=np.float32)*(1-u)+np.asarray(trans_chest[k+1],dtype=np.float32)*u
  qq={i:f(t).as_quat() for i,f in interp.items()};pose,_=matnodes(nodes,{root:np.asarray(roots_in[0],dtype=np.float32),chest:pc},qq)
  mats=np.stack([pose[i] for i in joints])@ib
  for si,side in enumerate('LR'):
   a,k0,c,f,low,floor=sides[side];p=(s+phases[si])%1;dz,dy,stance=stride_at(p,duty,travel,args.lift)
   v=np.sum(np.einsum('kij,j->ki',mats[J[low]],P4[low])*W[low,:,None],axis=0)[:3]
   wanted=P[low]+[0.,-floor+dy,dz];mid_error=max(mid_error,float(np.linalg.norm(v-wanted)))
   if stance:
    world=v+np.array([0.,0.,-travel*s])
    # Reset at the phase wrap; compare within each continuous stance only.
    sid=math.floor(s+phases[si]);key=(side,sid)
    if key not in anchors:anchors[key]=world
    stance_slip=max(stance_slip,float(np.linalg.norm(world-anchors[key])))
  y=np.sum(np.einsum('nkj,nj->nk',mats[cj,1,:],cp)*cw,axis=1);mid_pen=max(mid_pen,max(0.,-float(y.min())))
 if mid_error>.015 or mid_pen>.01 or stance_slip>.01:raise ValueError(f'Interpolation gate: {mid_error=} {mid_pen=} {stance_slip=}')

 out=bytearray(bb[:j['buffers'][0]['byteLength']]);orig=bytes(out)
 def add(x,typ):
  x=np.asarray(x,dtype='<f4');out.extend(b'\0'*(-len(out)%4));off=len(out);out.extend(x.tobytes());v=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':x.nbytes});a={'bufferView':v,'componentType':5126,'count':len(x),'type':typ}
  if typ=='SCALAR':a.update(min=[float(x.min())],max=[float(x.max())])
  j['accessors'].append(a);return len(j['accessors'])-1
 ti=add(times,'SCALAR');outputs=[(chest,'translation',add(trans_chest,'VEC3'))]+[(i,'rotation',add(q,'VEC4')) for i,q in tracks.items()]
 ri=add(roots_in,'VEC3');rm=add(roots_move,'VEC3')
 def clip(name,rootout):
  pairs=outputs+[(root,'translation',rootout)];return {'name':name,'samplers':[{'input':ti,'output':o,'interpolation':'LINEAR'} for i,p,o in pairs],'channels':[{'sampler':k,'target':{'node':i,'path':p}} for k,(i,p,o) in enumerate(pairs)],'extras':{'cycleSeconds':duration,'strideTravelMeters':travel,'dutyFactor':duty,'rootMotion':name.endswith('RootMotion'),'scope':'hind-foot contact candidate; wings extended for balance'}}
 assert bytes(out[:len(orig)])==orig;j['animations']=j.get('animations',[])+[clip('Walk_InPlace',ri),clip('Walk_RootMotion',rm)];j['buffers'][0]['byteLength']=len(out);save(args.out,j,bytes(out))
 meta={'model':Path(args.out).name,'clips':['Walk_InPlace','Walk_RootMotion'],'keys':N+1,'period':duration,'travel':travel,'speed':travel/duration,'duty':duty,'max_contact_vertex_error_m':max(foot_errors),'max_ground_penetration_m':max_pen,'max_leg_reach_ratio':max(reaches),'interpolated_samples':N*2+1,'max_interpolated_foot_error_m':mid_error,'max_interpolated_ground_penetration_m':mid_pen,'max_stance_slip_m':stance_slip,'input_binary_preserved':True,'source_sha256':hashlib.sha256(Path(args.optimized).read_bytes()).hexdigest(),'output_sha256':hashlib.sha256(Path(args.out).read_bytes()).hexdigest(),'status':'hind leg contact candidate; no wing-support gait, physical balance or game runtime acceptance'}
 Path(args.out).with_suffix('.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta))
if __name__=='__main__':main()
