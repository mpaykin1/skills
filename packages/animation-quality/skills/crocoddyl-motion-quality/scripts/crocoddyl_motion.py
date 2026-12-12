"""CPU native Box-FDDP draft on a calibrated fixed-base scalar URDF; no fallback."""
import argparse, importlib.metadata, json, subprocess, sys
from pathlib import Path
import numpy as np


def require(ok, msg):
    if not ok: raise ValueError(msg)


def trajectory_guard(q, y, t, names, limits, spec):
    q,y,t=map(lambda x:np.asarray(x,float),(q,y,t))
    require(q.ndim==2 and q.shape==y.shape and len(t)==len(q) and len(names)==q.shape[1] and 8<=len(q)<=300 and np.isfinite(q).all() and np.isfinite(y).all() and np.isfinite(t).all(),'invalid trajectories')
    dt=t[1]-t[0]; require(dt>0 and np.allclose(np.diff(t),dt,rtol=1e-8,atol=1e-10),'CFR required')
    edited=spec['crocoddyl_radii_native']; require(2<=len(edited)<=len(names) and set(edited)<=set(names),'at least two explicitly approved joints required')
    lock=sorted(set(spec['anchors'])|{0,1,len(t)-2,len(t)-1}); require(all(type(i)==int and 0<=i<len(t) for i in lock),'invalid anchors')
    require(np.array_equal(q[lock],y[lock]),'authored frames changed')
    out={}
    for j,n in enumerate(names):
        lo,hi=limits[n]; require(np.all((y[:,j]>=lo)&(y[:,j]<=hi)),'joint limit: '+n)
        if n not in edited:
            require(np.array_equal(q[:,j],y[:,j]),'unapproved joint changed: '+n); continue
        r=float(edited[n]); v=float(spec['crocoddyl_velocity_caps'][n]); a=float(spec['crocoddyl_acceleration_caps'][n]); require(np.isfinite([r,v,a]).all() and 0<r<=.05 and v>0 and a>0,'invalid reviewed limits: '+n)
        require(np.max(abs(y[:,j]-q[:,j]))<=r+1e-10,'correction radius exceeded: '+n)
        require(np.max(abs(np.diff(y[:,j])/dt))<=v+1e-9 and np.max(abs(np.diff(y[:,j],n=2)/dt**2))<=a+1e-9,'derivative caps exceeded: '+n)
        rms=lambda z,k: float(np.sqrt(np.mean((np.diff(z,n=k)/dt**k)**2)))
        b,c=rms(q[:,j],3),rms(y[:,j],3); ab,ac=rms(q[:,j],2),rms(y[:,j],2)
        require(c<=b+1e-8 and ac<=ab+1e-8,'motion regression: '+n)
        out[n]={'jerk_before':b,'jerk_after':c,'acceleration_before':ab,'acceleration_after':ac}
    require(any(m['jerk_before']>1e-8 and m['jerk_after']<.99*m['jerk_before'] for m in out.values()),'no meaningful improvement')
    return out


def solve_native(model,names,t,q, spec):
    require(importlib.metadata.version('crocoddyl')=='3.2.1.1','reviewed Crocoddyl 3.2.1.1 required')
    import pinocchio as pin
    import crocoddyl as cr
    m=pin.buildModelFromUrdf(str(model)); m.gravity.linear=np.array([0.,0.,-9.81]);m.gravity.angular=np.zeros(3)
    require(m.nq==m.nv==len(names) and set(list(m.names)[1:])==set(names),'unsupported model')
    order=[]
    for n in names:
        j=m.joints[m.getJointId(n)]; require(j.nq==j.nv==1 and j.idx_q==j.idx_v,'scalar joints required');order.append(j.idx_q)
    require(sorted(order)==list(range(len(names))),'mapping invalid')
    n=len(names);dt=t[1]-t[0]; native=np.empty_like(q);native[:,order]=q
    v=np.vstack([(native[1]-native[0])/dt,np.diff(native,axis=0)/dt]); states=np.hstack([native,v]);caps=np.empty(n);caps[order]=[float(spec['crocoddyl_effort_caps'][k]) for k in names]
    require(np.isfinite(caps).all() and np.all(caps>0),'reviewed effort caps required')
    # Position and velocity costs are scaled per native unit, not pooled raw rad/m.
    scales=np.empty(n);scales[order]=[float(spec['crocoddyl_state_scales'][k]) for k in names]; require(np.isfinite(scales).all() and np.all(scales>0),'reviewed state scales required')
    weights=np.r_[1/scales**2,(dt/scales)**2];state=cr.StateMultibody(m);act=cr.ActuationModelFull(state);d=m.createData()
    require(act.nu==n,'full actuation required'); locks=set(spec['anchors'])|{0,1,len(t)-2,len(t)-1}
    def action(k,terminal=False):
        costs=cr.CostModelSum(state,n); activation=cr.ActivationModelWeightedQuad(weights)
        res=cr.ResidualModelState(state,states[k],n)
        costs.addCost('pose',cr.CostModelResidual(state,activation,res),10000. if k in locks else 1.)
        if not terminal:
            costs.addCost('effort',cr.CostModelResidual(state,cr.ActivationModelWeightedQuad(1/caps**2),cr.ResidualModelControl(state,n)),.01)
        dam=cr.DifferentialActionModelFreeFwdDynamics(state,act,costs);iam=cr.IntegratedActionModelEuler(dam,0. if terminal else dt)
        if not terminal: iam.u_lb=-caps;iam.u_ub=caps
        return iam
    running=[action(k) for k in range(len(t)-1)];terminal=action(len(t)-1,True)
    controls=[np.clip(np.asarray(pin.rnea(m,d,native[k],v[k],(v[k+1]-v[k])/dt)).copy(),-caps,caps) for k in range(len(t)-1)]
    ocp=cr.ShootingProblem(states[0],running,terminal);solver=cr.SolverBoxFDDP(ocp)
    require(bool(solver.solve(list(states),controls,100,False)),'native Box-FDDP did not converge')
    xs=np.asarray(solver.xs,float);us=np.asarray(solver.us,float)
    require(xs.shape==states.shape and us.shape==(len(t)-1,n) and np.isfinite(xs).all() and np.isfinite(us).all() and np.all(abs(us)<=caps+1e-8),'native solution invalid')
    # Replay each integrated action; reject dynamically inconsistent multiple-shooting solutions.
    require(np.max(abs(xs[0]-states[0]))<=1e-8,'initial state changed')
    for k,am in enumerate(running):
        ad=am.createData();am.calc(ad,xs[k],us[k]);require(np.max(abs(np.asarray(ad.xnext)-xs[k+1]))<=1e-7,'native rollout defect')
    return xs[:,:n][:,order].copy()


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('model','motion','reference','spec','worker','output'):p.add_argument(k,type=Path)
    p.add_argument('--worker-sha256',required=True);a=p.parse_args()
    root=Path(__file__).resolve().parents[2];sys.path[:0]=[str(root/'pinocchio-motion-quality'/'scripts'),str(root/'rbdl-motion-quality'/'scripts')]
    import pinocchio_motion as pm
    import rbdl_compare as rb
    s=json.loads(a.spec.read_text());require(s.get('crocoddyl_model_and_caps_reviewed') is True and s.get('confirm_unintended_jitter') is True and s.get('mode')=='once','reviewed one-shot jitter only')
    require(not a.output.exists() and rb.sha(a.worker)==a.worker_sha256,'output exists or worker hash mismatch')
    cmd=[sys.executable,str(root/'rbdl-motion-quality'/'scripts'/'rbdl_compare.py'),str(a.model),str(a.motion),str(a.reference),str(a.spec),str(a.worker),'--worker-sha256',a.worker_sha256]
    prior=json.loads(subprocess.run(cmd,check=True,capture_output=True,text=True,timeout=300).stdout);require(prior['status']=='diagnostics_only','native baseline gate failed')
    names,t,q=pm.solver().read_motion(a.motion);limits=pm.urdf_joints(a.model);require(8<=len(t)<=300 and 2<=len(names)<=32,'bounded CPU budget')
    # Only round tiny numerical residuals to preserve exact anchors and other joints; all guards run on snapped CSV.
    y=solve_native(a.model,names,t,q,s);lock=sorted(set(s['anchors'])|{0,1,len(t)-2,len(t)-1});frozen=np.ones(q.shape,dtype=bool)
    for n in s['crocoddyl_radii_native']:frozen[:,names.index(n)]=False
    frozen[lock]=True;require(np.max(abs(y[frozen]-q[frozen]))<=1e-9,'soft tracking did not preserve protected values');y[frozen]=q[frozen]
    metrics=trajectory_guard(q,y,t,names,limits,s)
    ref=json.loads(a.reference.read_text());target=np.asarray(ref['positions'],float);markers=ref['frame_names']
    b,tb=pm.native(a.model,names,t,q,markers,limits,True);c,tc=pm.native(a.model,names,t,y,markers,limits,True);pm.nonregress(pm.metrics(b,target,[],tb),pm.metrics(c,target,[],tc))
    r0,p0,_=rb.native(a.worker,a.model,names,t,q);r1,p1,_=rb.native(a.worker,a.model,names,t,y);rb.nonregress(r0,r1);rb.nonregress(p0,p1)
    caps=np.array([float(s['crocoddyl_effort_caps'][k]) for k in names]);require(np.all(abs(r1)<=caps+1e-8) and np.all(abs(p1)<=caps+1e-8),'candidate inverse demand caps exceeded')
    for k,f in [('model_sha256',a.model),('motion_sha256',a.motion),('reference_sha256',a.reference)]:require(s[k]==rb.sha(f),'source changed')
    require(rb.sha(a.worker)==a.worker_sha256,'worker changed')
    with a.output.open('x') as f:np.savetxt(f,np.column_stack([t,y]),delimiter=',',header=','.join(['time']+names),comments='',fmt='%.17g')
    print(json.dumps({'status':'candidate_only','backend':'native-crocoddyl-boxfddp','metrics':metrics},allow_nan=False))

if __name__=='__main__':main()
