"""Native two-engine fixed-base unloaded inverse-dynamics gate; no emulation."""
import argparse, hashlib, json, subprocess, sys, tempfile, xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np

def require(ok,msg):
    if not ok: raise ValueError(msg)

def sha(p):
    with Path(p).open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()

def compare(a,b):
    a,b=np.asarray(a,float),np.asarray(b,float)
    require(a.shape==b.shape and a.ndim==2 and a.size>0 and np.isfinite(a).all() and np.isfinite(b).all(),'native results shape/finite')
    err=np.abs(a-b); limit=1e-6+1e-5*np.maximum(np.abs(a),np.abs(b))
    require(np.all(err<=limit),'RBDL/Pinocchio disagreement; review URDF inertias, axes, gravity, joint map')
    return np.max(err,axis=0).tolist()

def nonregress(a,b):
    a,b=np.asarray(a,float),np.asarray(b,float)
    require(a.shape==b.shape and a.ndim==2 and a.size>0 and np.isfinite(a).all() and np.isfinite(b).all(),'invalid demand')
    for fn in (lambda x:np.sqrt(np.mean(x*x,axis=0)),lambda x:np.max(np.abs(x),axis=0)):
        u,v=fn(a),fn(b); require(np.all(v<=u+1e-6+.01*u),'inverse demand regression')

def native(exe,model,names,t,x):
    import importlib.metadata
    importlib.metadata.version('pin')
    import pinocchio as pin
    m=pin.buildModelFromUrdf(str(model));d=m.createData()
    require(m.nq==m.nv==len(names) and set(list(m.names)[1:])==set(names),'unsupported Pinocchio model')
    m.gravity.linear=np.array([0.,0.,-9.81]);m.gravity.angular=np.zeros(3)
    order=[]
    for n in names:
        j=m.joints[m.getJointId(n)]; require(j.nq==j.nv==1 and j.idx_q==j.idx_v,'not scalar');order.append(j.idx_q)
    require(sorted(order)==list(range(len(names))),'bad joint mapping')
    joints={j.attrib['name']:j for j in ET.parse(model).getroot().findall('joint')}
    links=[joints[n].find('child').attrib['link'] for n in names]
    require(len(set(links))==len(links) and all(k and not any(c.isspace() for c in k) for k in links),'bad RBDL child map')
    dt=t[1]-t[0];v=np.gradient(x,dt,axis=0,edge_order=2);a=np.gradient(v,dt,axis=0,edge_order=2)
    values=np.concatenate([x,v,a],axis=1)
    inp=f'{len(names)} {len(t)}\n'+' '.join(links)+'\n'+'\n'.join(' '.join(format(z,'.17g') for z in row) for row in values)+'\n'
    result=subprocess.run([str(exe.resolve()),str(model.resolve())],input=inp,text=True,capture_output=True,timeout=120,check=True)
    rr=np.array([[float(z) for z in row.split()] for row in result.stdout.strip().splitlines()]);require(rr.shape==x.shape,'RBDL output mismatch')
    pp=[]
    for i in range(len(t)):
        q=np.empty(len(names));qd=q.copy();qdd=q.copy();q[order]=x[i];qd[order]=v[i];qdd[order]=a[i]
        pp.append(np.asarray(pin.rnea(m,d,q,qd,qdd)).copy()[order])
    pp=np.asarray(pp);return rr,pp,compare(rr,pp)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('model','motion','reference','spec','worker'):p.add_argument(k,type=Path)
    p.add_argument('--worker-sha256',required=True);p.add_argument('--output',type=Path);a=p.parse_args()
    require(a.worker.is_file() and sha(a.worker)==a.worker_sha256,'reviewed native executable hash required')
    s=json.loads(a.spec.read_text());require(s.get('unloaded_inverse_dynamics_confirmed') is True and s.get('inertia_and_gravity_reviewed') is True and s.get('no_ground_contact_confirmed') is True and s.get('contacts')==[] and s.get('rbdl_fixed_zup_unloaded_reviewed') is True,'only reviewed fixed-base no-load model with Z-up -9.81 gravity')
    require(not a.output or not a.output.exists(),'output exists')
    path=Path(__file__).resolve().parents[2]/'pinocchio-motion-quality'/'scripts';sys.path.insert(0,str(path));import pinocchio_motion as pm
    qmod=pm.solver(); names,t,x=qmod.read_motion(a.motion)
    with tempfile.TemporaryDirectory() as tmp:
        candidate=Path(tmp)/'candidate.csv'
        # Existing gate owns input provenance, joint bounds, reference/anchor checks and SciPy smoothing.
        cmd=[sys.executable,str(path/'pinocchio_motion.py'),str(a.model),str(a.motion),str(a.reference),str(a.spec)]
        if a.output:cmd+=['--output',str(candidate)]
        prior=json.loads(subprocess.run(cmd,check=True,capture_output=True,text=True,timeout=180).stdout)
        require(prior.get('backend')=='native-pinocchio' and prior.get('status')==('candidate_only' if a.output else 'diagnostics_only'),'prior native gate failed')
        r0,p0,e0=native(a.worker,a.model,names,t,x);out={'status':'diagnostics_only','cross_engine_max_error_native':e0,'joint_names':names}
        if a.output:
            nn,tt,y=qmod.read_motion(candidate);require(nn==names and np.array_equal(tt,t),'candidate timeline changed')
            r1,p1,e1=native(a.worker,a.model,names,t,y);nonregress(r0,r1);nonregress(p0,p1)
            require(sha(a.motion)==s['motion_sha256'] and sha(a.model)==s['model_sha256'] and sha(a.reference)==s['reference_sha256'],'source changed')
            with a.output.open('xb') as f:f.write(candidate.read_bytes())
            out.update(status='candidate_only',candidate_cross_engine_max_error_native=e1)
        print(json.dumps(out,allow_nan=False))
if __name__=='__main__':main()
