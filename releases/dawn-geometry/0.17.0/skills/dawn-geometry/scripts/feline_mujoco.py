"""Offline MuJoCo 3.3.7 audit of calibrated feline MJCF and exact NLA poses.
No automatic motion generation or gameplay physics. Native engine required.
"""
import hashlib, json, math, pathlib, xml.etree.ElementTree as ET
import numpy as np
from feline_gate import PAWS, need

VERSION='3.3.7'

def checked(ref, limit):
    p=pathlib.Path(ref['file']);need(p.is_file() and p.stat().st_size<=limit,'missing/oversized MuJoCo input')
    data=p.read_bytes();need(hashlib.sha256(data).hexdigest()==ref['sha256'],'MuJoCo input SHA mismatch');return data

def recipe(ref, feline, rig):
    raw=checked(ref,1024*1024);r=json.loads(raw)
    need(r['schema']=='dawn-feline-mujoco-v1' and r['source_sha256']==feline['source_sha256'] and r['assetId']==feline['assetId'] and r['clip']==feline['clip'] and abs(r['fps']-feline['fps'])<1e-6,'MuJoCo/rig timeline mismatch')
    need(r['calibration_reviewed'] is True and r['limits_reviewed'] is True,'approved physical proxy required')
    need(r['root_mode']==feline['root_mode'],'root convention mismatch')
    markers=r['marker_bones'];need(set(PAWS)|{'pelvis','chest','head'}<=set(markers) and len(set(markers.values()))==len(markers) and set(markers.values())<=set(rig.pose.bones.keys()),'physical marker bone mapping')
    need(all(markers[k]==feline['paw_bones'][k] for k in PAWS),'same paw anchors required')
    need(set(r['sites'])==set(markers) and len(set(r['sites'].values()))==len(markers),'distinct physical sites')
    need(set(r['paw_geoms'])==set(PAWS) and len(set(r['paw_geoms'].values()))==4,'distinct physical paw geoms')
    need(isinstance(r['support_geoms'],list) and 1<=len(set(r['support_geoms']))==len(r['support_geoms'])<=32,'explicit support geometry')
    need(0<float(r['marker_tolerance_m'])<=min(.015,.03*feline['stride_m']),'marker tolerance')
    need(0<float(r['max_penetration_m'])<=.005,'penetration tolerance')
    need(0<float(r['contact_distance_m'])<=.005,'contact distance')
    need(feline['root_mode']=='world' or feline['clip']['name'] in ('idle','walk','trot','gallop'),'accelerating/jump clips require authored world root')
    return r

def evaluate(r,feline,actual):
    import io, mujoco as mj
    need(mj.__version__==VERSION,'exact reviewed MuJoCo version required')
    xml=checked(r['model'],2*1024*1024);doc=ET.fromstring(xml)
    need(doc.tag=='mujoco','MJCF required')
    for e in doc.iter():
        need(e.tag not in ('include','plugin','extension','asset','attach','flexcomp','composite') and not any(k in e.attrib for k in ('file','meshdir','texturedir','assetdir')),'external/plugin/procedural MJCF unsupported')
    m=mj.MjModel.from_xml_string(xml.decode('utf8'));d=mj.MjData(m)
    need(m.nq<=256 and m.nv<=256 and m.ngeom<=256 and m.nbody<=128 and m.nmocap==0 and m.neq==0,'unsupported physical proxy')
    need(np.allclose(m.opt.gravity,[0,0,-9.81],atol=.05,rtol=0),'calibrated Z-up gravity required')
    root_name=r['root_body'];root=mj.mj_name2id(m,mj.mjtObj.mjOBJ_BODY,root_name);need(root>0,'cat root body required')
    def under_root(i):
        while i>0 and i!=root:i=int(m.body_parentid[i])
        return i==root
    def obj(kind,name):
        i=mj.mj_name2id(m,kind,name);need(i>=0,'unknown MJCF name: '+name);return i
    sites={k:obj(mj.mjtObj.mjOBJ_SITE,v) for k,v in r['sites'].items()};geoms={k:obj(mj.mjtObj.mjOBJ_GEOM,v) for k,v in r['paw_geoms'].items()};supports={obj(mj.mjtObj.mjOBJ_GEOM,v) for v in r['support_geoms']}
    need(all(under_root(int(m.site_bodyid[i])) for i in sites.values()),'sites must belong to cat')
    need(all(m.site_bodyid[sites[k]]==m.geom_bodyid[g] for k,g in geoms.items()),'paw site/geom body mismatch')
    need(not supports.intersection(geoms.values()) and all(int(m.geom_bodyid[g])==0 for g in supports),'static world support required')
    with np.load(io.BytesIO(checked(r['trajectory'],32*1024*1024)),allow_pickle=False) as archive:
        need(set(archive.files)=={'time','qpos'},'exact trajectory fields');t=np.array(archive['time'],dtype=float);q=np.array(archive['qpos'],dtype=float)
    start,end=feline['clip']['start'],feline['clip']['end'];n=end-start+1;dt=1/feline['fps']
    need(n==len(actual) and t.shape==(n,) and q.shape==(n,m.nq) and np.isfinite(q).all() and np.allclose(t,np.arange(n)*dt,atol=1e-7,rtol=0),'exact CFR clip trajectory required')
    # Source must be authored world coordinates or independently compensated steady in-place gait.
    velocity=np.array(feline['root_velocity_mps'],float)
    v=np.zeros((n,m.nv));a=np.zeros_like(v)
    for i in range(n):
        l=max(0,i-1);h=min(n-1,i+1);mj.mj_differentiatePos(m,v[i],(h-l)*dt,q[l],q[h])
    a[:]=np.gradient(v,dt,axis=0)
    contacts={k:{f-start for lo,hi in feline['contacts'][k] for f in range(lo,hi+1)} for k in PAWS}
    max_error=0.;max_pen=0.;com=[];demand=[];actual_contacts=[]
    for i in range(n):
        d.qpos[:]=q[i];d.qvel[:]=v[i]
        for j in range(m.njnt):
            typ=m.jnt_type[j];adr=int(m.jnt_qposadr[j]);
            if typ in (mj.mjtJoint.mjJNT_FREE,mj.mjtJoint.mjJNT_BALL):
                p=adr+3 if typ==mj.mjtJoint.mjJNT_FREE else adr;need(abs(np.linalg.norm(q[i,p:p+4])-1)<1e-5,'invalid joint quaternion')
            if m.jnt_limited[j] and typ in (mj.mjtJoint.mjJNT_HINGE,mj.mjtJoint.mjJNT_SLIDE):
                lo,hi=m.jnt_range[j];need(lo-1e-6<=q[i,adr]<=hi+1e-6,'joint limit violation')
            if m.jnt_limited[j] and typ==mj.mjtJoint.mjJNT_BALL:
                need(2*math.acos(min(1.,abs(q[i,adr])))<=m.jnt_range[j,1]+1e-6,'ball joint limit violation')
        mj.mj_forward(m,d)
        for k,s in sites.items():
            target=np.asarray(actual[i][k],float)+velocity*t[i];err=float(np.linalg.norm(d.site_xpos[s]-target));need(math.isfinite(err),'nonfinite marker error');max_error=max(max_error,err)
        touching=set()
        for ci in range(d.ncon):
            c=d.contact[ci];g1,g2=int(c.geom1),int(c.geom2);dist=float(c.dist)
            need(math.isfinite(dist),'nonfinite contact');max_pen=max(max_pen,-dist)
            for k,g in geoms.items():
                if dist<=r['contact_distance_m'] and ((g1==g and g2 in supports) or (g2==g and g1 in supports)):touching.add(k)
        expected={k for k in PAWS if i in contacts[k]};need(expected==touching,f'physical paw contact mismatch at frame {start+i}: {expected} vs {touching}')
        actual_contacts.append(sorted(touching));com.append(np.array(d.subtree_com[root],copy=True));d.qacc[:]=a[i];mj.mj_inverse(m,d);demand.append(np.array(d.qfrc_inverse,copy=True))
    need(max_error<=r['marker_tolerance_m'],'MJCF diverges from actual evaluated Rigify/NLA pose')
    need(max_pen<=r['max_penetration_m'],'physical penetration limit exceeded')
    com=np.array(com);forces=np.array(demand);need(np.isfinite(com).all() and np.isfinite(forces).all(),'nonfinite dynamics')
    # Flight interval(s) are reviewed, inclusive source frame indices. No inferred takeoff or replay.
    flight=r.get('flight_intervals',[]);name=feline['clip']['name'];is_jump=name.startswith('jump') or name in ('leap','vault')
    if is_jump and name not in ('jump_start','jump_land','jump_anticipation','jump_takeoff','jump_recovery'):need(bool(flight),'jump flight phase required')
    flight_error=0.
    for lo,hi in flight:
        need(type(lo)==type(hi)==int and start<=lo<hi<=end and hi-lo>=3,'flight interval must have at least four samples')
        l,h=lo-start,hi-start;need(all(not actual_contacts[i] for i in range(l,h+1)),'contact during declared flight')
        acceleration=(com[l+2:h+1]-2*com[l+1:h]+com[l:h-1])/dt**2
        err=float(np.max(np.linalg.norm(acceleration-m.opt.gravity,axis=1)));flight_error=max(flight_error,err)
        need(err<=float(r['flight_acceleration_tolerance_mps2'])<=3.,'nonballistic COM flight')
    # Inverse demand is per DOF and diagnostic, not a muscle/torque feasibility proof.
    return {'schema':'dawn-feline-mujoco-audit-v1','backend':'mujoco','version':VERSION,'modelSha256':r['model']['sha256'],'trajectorySha256':r['trajectory']['sha256'],'maxMarkerErrorM':max_error,'maxPenetrationM':max_pen,'maxFlightAccelerationErrorMps2':flight_error,'inverseDemandPeakPerDof':np.max(np.abs(forces),axis=0).tolist(),'frames':n,'visualApproval':False,'forwardRolloutVerified':False}
