"""Native Ruckig offline velocity-intent profiles; not a physics controller."""
import argparse, hashlib, importlib.metadata, json, math, pathlib


def need(ok, msg):
    if not ok:
        raise ValueError(msg)


def vec(r, name, positive=False):
    v=r[name]
    need(isinstance(v,list) and len(v)==2 and all(type(x) in (int,float) and math.isfinite(x) and (not positive or x>0) for x in v), name)
    return list(map(float,v))


def recipe(r):
    need(r['schema']=='dawn-feline-intent-v1' and r['limits_reviewed'] is True and r['grounded_intent_only'] is True,'reviewed grounded intent only')
    need(r['kind'] in ('accelerate','brake','turn','ground_transition'),'no flight or contact trajectory editing')
    need(isinstance(r['assetId'],str) and bool(r['assetId']), 'asset identity')
    hz=r['hz']; ticks=r['ticks']
    need(type(hz)==int and hz in (60,120) and type(ticks)==int and 4<=ticks<=5*hz,'fixed step duration')
    s=vec(r,'start_velocity'); e=vec(r,'target_velocity'); a=vec(r,'start_acceleration'); b=vec(r,'target_acceleration')
    v=vec(r,'max_velocity',True); acc=vec(r,'max_acceleration',True); j=vec(r,'max_jerk',True)
    need(v[0]<=20 and v[1]<=25 and acc[0]<=100 and acc[1]<=200 and j[0]<=1000 and j[1]<=2000,'bounded reviewed caps')
    need(s[0]>=0 and e[0]>=0,'forward ground intent only')
    need(all(abs(x[i])<=cap[i] for x,cap in ((s,v),(e,v),(a,acc),(b,acc)) for i in range(2)),'boundary exceeds caps')
    if r['kind']=='brake':need(e[0]<=s[0],'brake target')
    if r['kind']=='accelerate':need(e[0]>=s[0],'acceleration target')
    return hz,ticks,s,e,a,b,v,acc,j


def audit(samples,r,substeps=1):
    hz,ticks,s,e,a,b,v,acc,j=recipe(r)
    need(len(samples)==ticks*substeps+1,'sample count')
    for k,x in enumerate(samples):
        need(abs(x['t']-k/(hz*substeps))<=1e-8,'sample time')
        vv=vec(x,'velocity'); aa=vec(x,'acceleration')
        need(vv[0]>=-1e-8 and all(abs(vv[i])<=v[i]+1e-8 and abs(aa[i])<=acc[i]+1e-8 for i in range(2)),'velocity or acceleration cap')
        if k:
            prev=samples[k-1]['acceleration'];need(all(abs(aa[i]-prev[i])*hz*substeps<=j[i]+1e-6 for i in range(2)),'sampled jerk cap')
    for item,vv,aa in ((samples[0],s,a),(samples[-1],e,b)):
        need(all(abs(item['velocity'][i]-vv[i])<=1e-7 and abs(item['acceleration'][i]-aa[i])<=1e-7 for i in range(2)),'boundary mismatch')


def generate(path,out):
    raw=path.read_bytes(); r=json.loads(raw); hz,ticks,s,e,a,b,v,acc,j=recipe(r)
    need(not out.exists(),'new output required')
    need(importlib.metadata.version('ruckig')=='0.15.3','reviewed Ruckig required')
    from ruckig import Ruckig, InputParameter, Trajectory, ControlInterface, Result
    dt=1/hz; duration=ticks*dt
    otg=Ruckig(2,dt); inp=InputParameter(2); traj=Trajectory(2)
    inp.control_interface=ControlInterface.Velocity
    inp.current_position=[0.,0.]; inp.current_velocity=s; inp.current_acceleration=a
    inp.target_velocity=e; inp.target_acceleration=b
    inp.max_velocity=v; inp.max_acceleration=acc; inp.max_jerk=j; inp.minimum_duration=duration
    result=otg.calculate(inp,traj)
    need(result==Result.Working or result==Result.Finished,'native solve failed')
    need(abs(traj.duration-duration)<=1e-8,'native duration differs; never pad/rescale')
    fine=[]
    for k in range(ticks*8+1):
        t=k/(hz*8); _,vel,ac=traj.at_time(min(t,traj.duration));fine.append({'t':t,'velocity':list(vel),'acceleration':list(ac)})
    audit(fine,r,8); samples=fine[::8];audit(samples,r)
    need(path.read_bytes()==raw,'source recipe changed')
    payload={'schema':'dawn-feline-intent-profile-v1','backend':'native-ruckig-0.15.3','recipeSha256':hashlib.sha256(raw).hexdigest(),'recipe':r,'samples':samples,'physicsAuthority':False,'visualApproval':False}
    with out.open('x') as f:json.dump(payload,f,allow_nan=False,separators=(',',':'))


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('recipe',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);args=p.parse_args();generate(args.recipe,args.output)
