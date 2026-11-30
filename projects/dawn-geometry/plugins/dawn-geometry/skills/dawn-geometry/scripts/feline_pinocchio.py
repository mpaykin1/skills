"""Independent native Pinocchio FK parity for a calibrated feline free-root rig.
Crocoddyl is a separate draft route. No invented joint states or physics claims.
"""
import hashlib, importlib.metadata, io, json, pathlib, math, xml.etree.ElementTree as ET
import numpy as np
from feline_gate import PAWS, need

def checked(ref,limit):
    p=pathlib.Path(ref['file']);need(p.is_file() and p.stat().st_size<=limit,'missing/oversized Pinocchio input');raw=p.read_bytes()
    need(hashlib.sha256(raw).hexdigest()==ref['sha256'],'Pinocchio input SHA mismatch');return raw

def recipe(ref,feline,physical):
    r=json.loads(checked(ref,1024*1024))
    need(r['schema']=='dawn-feline-pinocchio-v1' and r['source_sha256']==feline['source_sha256'] and r['assetId']==feline['assetId'] and r['clip']==feline['clip'] and abs(r['fps']-feline['fps'])<1e-6,'Pinocchio source/timeline mismatch')
    need(r['mapping_reviewed'] is True and r['root_mode']==feline['root_mode'],'reviewed model mapping/root required')
    need(r['mjcf_sha256']==physical['model']['sha256'] and r['mujoco_trajectory_sha256']==physical['trajectory']['sha256'],'same MuJoCo recipe required')
    need(set(r['frames'])==set(physical['marker_bones']) and len(set(r['frames'].values()))==len(r['frames']),'same distinct physical markers required')
    need(0<float(r['marker_tolerance_m'])<=float(physical['marker_tolerance_m']),'marker tolerance')
    need(0<float(r['paw_drift_tolerance_m'])<=.03*feline['stride_m'],'paw drift tolerance')
    need(isinstance(r['pin_version'],str) and bool(r['pin_version']),'reviewed native pin version required')
    return r

def evaluate(r,feline,actual):
    need(importlib.metadata.version('pin')==r['pin_version'],'reviewed official pin distribution required')
    import pinocchio as pin
    raw=checked(r['model'],2*1024*1024);need(b'<!DOCTYPE' not in raw.upper() and b'<!ENTITY' not in raw.upper(),'external URDF declarations forbidden')
    xml=ET.fromstring(raw);need(xml.tag=='robot','plain URDF required')
    need(not any(e.tag in ('mimic','gazebo','plugin','transmission','include','mesh') or any(k in e.attrib for k in ('filename','uri','url')) for e in xml.iter()),'external/unsupported URDF data')
    joints={}
    for j in xml.findall('joint'):
        name=j.attrib['name'];typ=j.attrib['type'];need(typ in ('fixed','revolute','prismatic'),'bounded scalar joints required')
        if typ=='fixed':continue
        lim=j.find('limit');need(lim is not None and name not in joints,'explicit unique joint limits');lo,hi=float(lim.attrib['lower']),float(lim.attrib['upper']);need(np.isfinite([lo,hi]).all() and lo<hi,'finite joint limits');joints[name]=(lo,hi)
    need(4<=len(joints)<=128,'feline DOF budget')
    # XML string path avoids external resource loading; free flyer uses xyzw.
    m=pin.buildModelFromXML(raw.decode('utf8'),pin.JointModelFreeFlyer());d=m.createData()
    need(m.nq==7+len(joints) and m.nv==6+len(joints) and len(m.names)==2+len(joints),'free-root model layout')
    need(m.joints[1].nq==7 and m.joints[1].nv==6 and m.joints[1].idx_q==0,'free-flyer root layout')
    indices={}
    for name,(lo,hi) in joints.items():
        jid=m.getJointId(name);need(1<jid<m.njoints,'native joint missing');j=m.joints[jid];need(j.nq==j.nv==1,'non-scalar joint');indices[name]=j.idx_q
    need(sorted(indices.values())==list(range(7,m.nq)),'native joint mapping')
    # Named frame lookup must be unambiguous (Pinocchio may share names across frame types).
    ids={}
    for key,name in r['frames'].items():
        candidates=[i for i,f in enumerate(m.frames) if f.name==name and f.type in (pin.FrameType.BODY,pin.FrameType.OP_FRAME,pin.FrameType.FIXED_JOINT)]
        need(len(candidates)==1,'ambiguous/missing calibrated marker frame: '+name);ids[key]=candidates[0]
    with np.load(io.BytesIO(checked(r['trajectory'],32*1024*1024)),allow_pickle=False) as f:
        need(set(f.files)=={'time','qpos'},'exact trajectory fields');t=np.asarray(f['time'],float);q=np.asarray(f['qpos'],float)
    n=feline['clip']['end']-feline['clip']['start']+1;dt=1/feline['fps']
    need(n==len(actual) and t.shape==(n,) and q.shape==(n,m.nq) and np.isfinite(q).all() and np.allclose(t,np.arange(n)*dt,atol=1e-7,rtol=0),'exact CFR free-root trajectory required')
    need(np.max(np.abs(np.linalg.norm(q[:,3:7],axis=1)-1))<=1e-5,'nonunit xyzw free-root quaternion')
    for name,(lo,hi) in joints.items():
        x=q[:,indices[name]];need(np.all((x>=lo-1e-7)&(x<=hi+1e-7)),'joint limit: '+name)
    velocity=np.array(feline['root_velocity_mps'],float);names=list(ids);poses=np.zeros((n,len(names),3));errors=[]
    for i in range(n):
        pin.forwardKinematics(m,d,q[i]);pin.updateFramePlacements(m,d)
        for j,key in enumerate(names):
            v=np.asarray(d.oMf[ids[key]].translation,float);target=np.asarray(actual[i][key],float)+velocity*t[i];need(v.shape==target.shape==(3,) and np.isfinite(v).all() and np.isfinite(target).all(),'nonfinite marker');poses[i,j]=v;errors.append(float(np.linalg.norm(v-target)))
    need(max(errors)<=r['marker_tolerance_m'],'Pinocchio FK diverges from evaluated NLA pose')
    start=feline['clip']['start'];drift={}
    for paw in PAWS:
        j=names.index(paw);peak=0.
        for lo,hi in feline['contacts'][paw]:
            p=poses[lo-start:hi-start+1,j];peak=max(peak,float(np.max(np.linalg.norm(p-p[0],axis=1))))
        need(peak<=r['paw_drift_tolerance_m'],'Pinocchio stance drift: '+paw);drift[paw]=peak
    return {'schema':'dawn-feline-pinocchio-audit-v1','backend':'pinocchio','version':r['pin_version'],'modelSha256':r['model']['sha256'],'trajectorySha256':r['trajectory']['sha256'],'mujocoTrajectorySha256':r['mujoco_trajectory_sha256'],'maxMarkerErrorM':max(errors),'maxPawDriftM':drift,'frames':n,'visualApproval':False,'dynamicsVerified':False}
