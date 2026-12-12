"""Protected Drake QP with native Pinocchio/RBDL cross-check; CPU, no fallback."""
import argparse, hashlib, importlib.metadata, json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.sparse import diags


def require(ok,msg):
    if not ok: raise ValueError(msg)


def sha(p):
    with Path(p).open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()


def problem(x,dt,locks,radius,lo,hi,vmax,amax):
    x=np.asarray(x,dtype=float); n=len(x)
    require(x.ndim==1 and 8<=n<=600 and np.isfinite(x).all(),'8–600 finite scalar samples required')
    require(np.isfinite([dt,radius,lo,hi,vmax,amax]).all() and dt>0 and 0<radius<=.05 and lo<hi and vmax>0 and amax>0,'invalid physical bounds')
    require(np.all((x>=lo)&(x<=hi)),'baseline joint limits exceeded')
    require(all(type(i)==int and 0<=i<n for i in locks),'invalid anchors')
    lock=np.array(sorted(set(locks)|{0,1,n-2,n-1}),int)
    require(len(lock)<n,'no free frames')
    lower=np.maximum(x-radius,lo);upper=np.minimum(x+radius,hi)
    lower[lock]=upper[lock]=x[lock]
    mats=[diags([(-1.)**(k-i)*__import__('math').comb(k,i) for i in range(k+1)],range(k+1),shape=(n-k,n),format='csr').toarray() for k in (1,2,3)]
    D1,D2,D3=mats
    Q=2*(np.eye(n)+25*D2.T@D2+64*D3.T@D3)
    return lower,upper,lock,D1,D2,D3,Q,-2*x,vmax*dt,amax*dt**2


def guard(x,y,dt,params):
    lower,upper,lock,D1,D2,D3,Q,b,v,a=params
    y=np.asarray(y,float)
    require(y.shape==x.shape and np.isfinite(y).all(),'invalid candidate')
    require(np.array_equal(y[lock],x[lock]),'anchors changed')
    require(np.all(y>=lower-1e-10) and np.all(y<=upper+1e-10),'position/radius exceeded')
    require(np.max(abs(D1@y))<=v+1e-10 and np.max(abs(D2@y))<=a+1e-10,'velocity/acceleration bound exceeded')
    rms=lambda z:float(np.sqrt(np.mean(z*z)))
    before={'jerk_rms':rms(D3@x)/dt**3,'accel_rms':rms(D2@x)/dt**2}
    after={'jerk_rms':rms(D3@y)/dt**3,'accel_rms':rms(D2@y)/dt**2}
    require(before['jerk_rms']>1e-10 and after['jerk_rms']<.99*before['jerk_rms'] and after['accel_rms']<=before['accel_rms']+1e-8,'no kinematic improvement')
    return before,after


def solve(x,dt,params):
    require(importlib.metadata.version('drake')=='1.59.0','use reviewed Drake 1.59.0')
    from pydrake.solvers import MathematicalProgram, Solve
    lower,upper,lock,D1,D2,D3,Q,b,v,a=params
    prog=MathematicalProgram(); z=prog.NewContinuousVariables(len(x),'q')
    prog.AddQuadraticCost(Q,b,z)
    prog.AddBoundingBoxConstraint(lower,upper,z)
    prog.AddLinearConstraint(D1,np.full(len(D1),-v),np.full(len(D1),v),z)
    prog.AddLinearConstraint(D2,np.full(len(D2),-a),np.full(len(D2),a),z)
    prog.SetInitialGuess(z,x)
    result=Solve(prog);require(result.is_success(),'Drake QP infeasible/failed')
    y=np.asarray(result.GetSolution(z),float).copy()
    require(np.max(abs(y[lock]-x[lock]))<=1e-8,'solver anchor violation')
    y[lock]=x[lock] # snap only numerical residuals; recheck every inequality
    return y,guard(x,y,dt,params)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('model','motion','reference','spec','worker','output'): p.add_argument(k,type=Path)
    p.add_argument('--worker-sha256',required=True);a=p.parse_args()
    require(not a.output.exists(),'output exists')
    s=json.loads(a.spec.read_text());require(s.get('confirm_unintended_jitter') is True and s.get('drake_limits_reviewed') is True,'explicit jitter and limits approval required')
    require(s.get('rbdl_fixed_zup_unloaded_reviewed') is True and s.get('unloaded_inverse_dynamics_confirmed') is True and s.get('inertia_and_gravity_reviewed') is True and s.get('no_ground_contact_confirmed') is True and s.get('contacts')==[],'fixed-base unloaded scope only')
    require(a.worker.is_file() and sha(a.worker)==a.worker_sha256,'worker hash mismatch')
    for k,f in [('model_sha256',a.model),('motion_sha256',a.motion),('reference_sha256',a.reference)]: require(s[k]==sha(f),'source hash mismatch')
    root=Path(__file__).resolve().parents[2]
    sys.path[:0]=[str(root/'pinocchio-motion-quality'/'scripts'),str(root/'rbdl-motion-quality'/'scripts')]
    import pinocchio_motion as pm
    import rbdl_compare as rb
    # Run existing baseline provenance, mapping, native pose and RBDL agreement gate.
    cmd=[sys.executable,str(root/'rbdl-motion-quality'/'scripts'/'rbdl_compare.py'),str(a.model),str(a.motion),str(a.reference),str(a.spec),str(a.worker),'--worker-sha256',a.worker_sha256]
    out=json.loads(subprocess.run(cmd,check=True,capture_output=True,text=True,timeout=300).stdout)
    require(out['status']=='diagnostics_only','baseline native gate failed')
    names,t,x=pm.solver().read_motion(a.motion); limits=pm.urdf_joints(a.model)
    j=names.index(s['edited_joint']);dt=t[1]-t[0]; lo,hi=limits[names[j]]
    pars=problem(x[:,j],dt,s['anchors'],float(s['radius_native']),lo,hi,float(s['drake_max_velocity_native_s']),float(s['drake_max_acceleration_native_s2']))
    ys,metrics=solve(x[:,j],dt,pars);y=x.copy();y[:,j]=ys
    pm.compare_candidate(x,y,j,pars[2],float(s['radius_native']))
    ref=json.loads(a.reference.read_text());markers=ref['frame_names'];target=np.asarray(ref['positions'],float)
    z0,t0=pm.native(a.model,names,t,x,markers,limits,True);z1,t1=pm.native(a.model,names,t,y,markers,limits,True)
    pm.nonregress(pm.metrics(z0,target,[],t0),pm.metrics(z1,target,[],t1))
    r0,p0,_=rb.native(a.worker,a.model,names,t,x);r1,p1,_=rb.native(a.worker,a.model,names,t,y)
    rb.nonregress(r0,r1);rb.nonregress(p0,p1)
    for k,f in [('model_sha256',a.model),('motion_sha256',a.motion),('reference_sha256',a.reference)]: require(s[k]==sha(f),'source changed')
    require(sha(a.worker)==a.worker_sha256,'worker changed')
    with a.output.open('x') as f: np.savetxt(f,np.column_stack([t,y]),delimiter=',',header=','.join(['time']+names),comments='',fmt='%.17g')
    print(json.dumps({'status':'candidate_only','backend':'native-drake','before':metrics[0],'after':metrics[1]},allow_nan=False))

if __name__=='__main__': main()
