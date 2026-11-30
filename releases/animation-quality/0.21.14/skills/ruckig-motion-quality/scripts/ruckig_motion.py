"""Native CPU Ruckig transition correction; independent dynamics gates; no fallback."""
import argparse, importlib.metadata, json, subprocess, sys
from pathlib import Path
import numpy as np


def require(ok, msg):
    if not ok: raise ValueError(msg)


def parameters(x, t, names, limits, s):
    n,d=x.shape
    require(12<=n<=600 and 1<=d<=128 and len(names)==d and np.isfinite(x).all(), 'invalid motion')
    dt=float(t[1]-t[0]); require(1/120-1e-10<=dt<=.1+1e-10 and np.allclose(np.diff(t),dt,atol=1e-10,rtol=0),'CFR required')
    a,b=s['ruckig_interval']; require(type(a)==type(b)==int and 3<=a<b<=n-4 and b-a>=7,'transition requires surrounding frames')
    anchors=s['anchors']; require(all(type(k)==int and 0<=k<n for k in anchors) and not any(a<k<b for k in anchors),'protected interior frame')
    edited=s['ruckig_joints']; require(1<=len(edited)<=16 and len(set(edited))==len(edited) and set(edited)<=set(names),'explicit joint list required')
    idx=np.array([names.index(k) for k in edited]); lo,hi=np.array([limits[k] for k in edited]).T
    def read(key):
        v=s[key];require(set(v)==set(edited),'complete caps: '+key);w=np.array([v[k] for k in edited],float);require(np.isfinite(w).all() and (w>0).all(),'invalid caps: '+key);return w
    r=read('ruckig_radii');v=read('ruckig_velocity_caps');acc=read('ruckig_acceleration_caps');j=read('ruckig_jerk_caps')
    require((r<=.05).all() and (lo<hi).all(),'radius / joint limits')
    q=x[:,idx];require(np.all(q>=lo) and np.all(q<=hi),'baseline limits')
    # Boundary derivatives come from unchanged exterior samples, not jittery interior.
    v0=(3*q[a]-4*q[a-1]+q[a-2])/(2*dt);v1=(-3*q[b]+4*q[b+1]-q[b+2])/(2*dt)
    a0=(2*q[a]-5*q[a-1]+4*q[a-2]-q[a-3])/dt**2;a1=(2*q[b]-5*q[b+1]+4*q[b+2]-q[b+3])/dt**2
    require(np.all(np.abs([v0,v1])<=v+1e-10) and np.all(np.abs([a0,a1])<=acc+1e-10),'boundary exceeds limits')
    return a,b,idx,lo,hi,r,v,acc,j,dt,v0,v1,a0,a1


def guard(x,y,p):
    a,b,idx,lo,hi,r,v,acc,j,dt,*_=p
    require(x.shape==y.shape and np.isfinite(y).all(),'candidate shape')
    allowed=np.zeros(x.shape,bool);allowed[a+1:b,idx]=True
    require(np.array_equal(x[~allowed],y[~allowed]),'outside transition or protected joint changed')
    q=y[:,idx];require(np.all(q>=lo-1e-10) and np.all(q<=hi+1e-10) and np.all(np.abs(q-x[:,idx])<=r+1e-10),'position or radius violation')
    # Include unchanged neighboring samples to inspect both seams.
    u=x[a-3:b+4,idx];w=y[a-3:b+4,idx]
    for order,cap in [(1,v),(2,acc),(3,j)]:
        require(np.all(np.abs(np.diff(w,n=order,axis=0))/dt**order<=cap+1e-7),'sample derivative cap exceeded')
    def rms(z,k):return np.sqrt(np.mean((np.diff(z,n=k,axis=0)/dt**k)**2,axis=0))
    before,after=rms(u,3),rms(w,3);ab,aa=rms(u,2),rms(w,2)
    require(np.all(after<=before+1e-8) and np.any(after<.99*before) and np.all(aa<=ab+1e-8),'no nonregressing jerk improvement')
    return {'jerk_rms_before':before.tolist(),'jerk_rms_after':after.tolist(),'accel_rms_before':ab.tolist(),'accel_rms_after':aa.tolist()}


def solve(x,p):
    require(importlib.metadata.version('ruckig')=='0.15.3','reviewed Ruckig 0.15.3 required')
    from ruckig import Ruckig, InputParameter, Trajectory, Result
    a,b,idx,lo,hi,r,v,acc,j,dt,v0,v1,a0,a1=p
    n=len(idx);duration=(b-a)*dt;inp=InputParameter(n)
    for name, val in [('current_position',x[a,idx]),('target_position',x[b,idx]),('current_velocity',v0),('target_velocity',v1),('current_acceleration',a0),('target_acceleration',a1),('max_velocity',v),('max_acceleration',acc),('max_jerk',j)]:setattr(inp,name,val.tolist())
    inp.minimum_duration=duration
    engine=Ruckig(n,dt);traj=Trajectory(n)
    status=engine.calculate(inp,traj);require(status in (Result.Working,Result.Finished),'native trajectory failed')
    require(abs(traj.duration-duration)<=1e-8,'cannot meet authored duration')
    for i,ext in enumerate(traj.position_extrema):require(ext.min>=lo[i]-1e-10 and ext.max<=hi[i]+1e-10,'native position extrema exceeded')
    # Native trajectory provides the continuous jerk-limited profile; check sampled states independently.
    y=x.copy()
    for k in range((b-a)*8+1):
        pos,vel,ac=map(lambda z:np.asarray(z,float),traj.at_time(min(k*dt/8,traj.duration)))
        require(np.isfinite([pos,vel,ac]).all() and np.all(abs(vel)<=v+1e-8) and np.all(abs(ac)<=acc+1e-8),'native derivative sample violation')
        if k%8==0:
            frame=a+k//8
            if frame in (a,b):
                ev,ea=(v0,a0) if frame==a else (v1,a1)
                require(np.allclose(pos,x[frame,idx],atol=1e-8,rtol=0) and np.allclose(vel,ev,atol=1e-8,rtol=0) and np.allclose(ac,ea,atol=1e-8,rtol=0),'native endpoint mismatch')
            else:y[frame,idx]=pos
    return y,guard(x,y,p)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for k in ('model','motion','reference','spec','worker','output'):parser.add_argument(k,type=Path)
    parser.add_argument('--worker-sha256',required=True);a=parser.parse_args();s=json.loads(a.spec.read_text())
    require(not a.output.exists(),'output already exists')
    require(s.get('ruckig_transition_reviewed') is True and s.get('confirm_unintended_jitter') is True and s.get('mode')=='once','explicit noncombat transition review required')
    require(s.get('rbdl_fixed_zup_unloaded_reviewed') is True and s.get('unloaded_inverse_dynamics_confirmed') is True and s.get('inertia_and_gravity_reviewed') is True and s.get('no_ground_contact_confirmed') is True and s.get('contacts')==[],'fixed-base unloaded scope only')
    root=Path(__file__).resolve().parents[2];sys.path[:0]=[str(root/'pinocchio-motion-quality/scripts'),str(root/'rbdl-motion-quality/scripts')]
    import pinocchio_motion as pm
    import rbdl_compare as rb
    def verify():
        for k,f in [('model_sha256',a.model),('motion_sha256',a.motion),('reference_sha256',a.reference)]:require(pm.sha(f)==s[k],'source hash mismatch')
        require(rb.sha(a.worker)==a.worker_sha256,'worker hash mismatch')
    verify()
    cmd=[sys.executable,str(root/'rbdl-motion-quality/scripts/rbdl_compare.py'),str(a.model),str(a.motion),str(a.reference),str(a.spec),str(a.worker),'--worker-sha256',a.worker_sha256]
    out=json.loads(subprocess.run(cmd,check=True,capture_output=True,text=True,timeout=300).stdout);require(out['status']=='diagnostics_only','native baseline gate failed')
    names,t,x=pm.solver().read_motion(a.motion);lim=pm.urdf_joints(a.model);p=parameters(x,t,names,lim,s);y,m=solve(x,p)
    ref=json.loads(a.reference.read_text());target=np.asarray(ref['positions'],float);markers=ref['frame_names']
    z0,t0=pm.native(a.model,names,t,x,markers,lim,True);z1,t1=pm.native(a.model,names,t,y,markers,lim,True)
    pm.nonregress(pm.metrics(z0,target,[],t0),pm.metrics(z1,target,[],t1))
    r0,p0,_=rb.native(a.worker,a.model,names,t,x);r1,p1,_=rb.native(a.worker,a.model,names,t,y);rb.nonregress(r0,r1);rb.nonregress(p0,p1)
    verify()
    with a.output.open('x') as f:np.savetxt(f,np.column_stack([t,y]),delimiter=',',header=','.join(['time']+names),comments='',fmt='%.17g')
    print(json.dumps({'status':'candidate_only','backend':'native-ruckig','metrics':m},allow_nan=False))

if __name__=='__main__':main()
