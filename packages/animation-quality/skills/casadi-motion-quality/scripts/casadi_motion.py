"""CPU CasADi/IPOPT robust tracking with shared Drake constraints and native cross-engine guards."""
import argparse, hashlib, importlib.metadata, json, subprocess, sys
from pathlib import Path
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'drake-motion-quality'/'scripts'))
from drake_motion import require, sha, problem, guard


def solve(x,dt,params):
    require(importlib.metadata.version('casadi')=='3.7.2','use reviewed CasADi 3.7.2')
    import casadi as ca
    lower,upper,lock,D1,D2,D3,Q,b,v,a=params
    # Remove fixed coordinates from optimization, preserving them exactly.
    free=np.flatnonzero(lower<upper)
    require(len(free)>0,'no free samples')
    z=ca.MX.sym('free',len(free))
    E=np.eye(len(x))[:,free]
    base=np.array(lower,copy=True); base[free]=0.
    q=ca.DM(base)+ca.DM(E)@z
    delta=max(float(np.max(upper-lower))/8.,1e-6)
    residual=(q-ca.DM(x))/delta
    # Non-quadratic pseudo-Huber tracking downweights isolated input outliers;
    # quadratic smoothness and hard derivative constraints shared with Drake.
    f=2*delta**2*ca.sum1(ca.sqrt(1+residual**2)-1)+25*ca.sumsqr(ca.DM(D2)@q)+64*ca.sumsqr(ca.DM(D3)@q)
    g=ca.vertcat(ca.DM(D1)@q,ca.DM(D2)@q)
    caps=np.r_[np.full(len(D1),v),np.full(len(D2),a)]
    opts={'ipopt.print_level':0,'ipopt.sb':'yes','print_time':False,'ipopt.max_iter':500,'ipopt.tol':1e-10,'ipopt.constr_viol_tol':1e-10,'ipopt.bound_relax_factor':0.0,'ipopt.max_cpu_time':30.0}
    opt=ca.nlpsol('aq_robust','ipopt',{'x':z,'f':f,'g':g},opts)
    res=opt(x0=x[free],lbx=lower[free],ubx=upper[free],lbg=-caps,ubg=caps)
    require(opt.stats()['success'] and opt.stats()['return_status']=='Solve_Succeeded','IPOPT failed or only acceptable convergence')
    y=base.copy();y[free]=np.asarray(res['x']).reshape(-1)
    return y,guard(x,y,dt,params)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('model','motion','reference','spec','worker','output'): p.add_argument(k,type=Path)
    p.add_argument('--worker-sha256',required=True);a=p.parse_args()
    require(not a.output.exists(),'output exists')
    s=json.loads(a.spec.read_text());require(s.get('confirm_unintended_jitter') is True and s.get('drake_limits_reviewed') is True and s.get('casadi_robust_tracking_reviewed') is True,'explicit jitter and limits approval required')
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
    print(json.dumps({'status':'candidate_only','backend':'native-casadi-ipopt','before':metrics[0],'after':metrics[1]},allow_nan=False))

if __name__=='__main__': main()
