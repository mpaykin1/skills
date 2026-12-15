"""Native Coal CPU clearance gate on evaluated, reviewed rigid proxy transforms."""
import argparse, hashlib, importlib.metadata, itertools, json
from pathlib import Path
import numpy as np


def require(ok, message):
    if not ok: raise ValueError(message)


def sha(path):
    with Path(path).open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()


def load_spec(path):
    require(path.stat().st_size <= 2*1024**2, 'spec too large')
    s=json.loads(path.read_text())
    require(s.get('rights_confirmed') is True and s.get('proxy_coverage_reviewed') is True and s.get('pair_policy_reviewed') is True,'approved rig proxy and pair policy required')
    require(s['axes']=='blender-world-z-up-metres' and s['hero_id'] and s['clip'],'identity/units required')
    proxies=s['proxies']; names=[p['object'] for p in proxies]
    require(2<=len(names)<=64 and len(set(names))==len(names) and all(isinstance(n,str) and n for n in names),'2–64 unique named proxies')
    for p in proxies:
        kind=p['shape']; d=np.asarray(p['dimensions_m'],float)
        require(kind in ('sphere','box','capsule') and d.shape==({'sphere':(1,), 'box':(3,), 'capsule':(2,)}[kind]) and np.isfinite(d).all() and np.all((d>0)&(d<=100)),'invalid proxy shape/dimensions')
    start,end,sub=s['start_frame'],s['end_frame'],s['substeps']
    require(all(type(k)==int for k in (start,end,sub)) and 0<=start<end and 1<=sub<=8 and (end-start)*sub+1<=4800,'invalid sample grid')
    fps=float(s['fps']); require(np.isfinite(fps) and 10<=fps<=120,'invalid fps')
    total=set(itertools.combinations(range(len(names)),2)); policies={}
    for p in s['pairs']:
        i,j=sorted(names.index(k) for k in p['objects']); key=(i,j)
        require(key in total and key not in policies,'duplicate/invalid pair')
        if p['policy']=='forbid':
            margin=float(p['margin_m']); require(np.isfinite(margin) and 0<=margin<=.1,'invalid clearance margin')
            policies[key]=margin
        else:
            require(p['policy']=='exclude' and isinstance(p.get('reason'),str) and p['reason'].strip(),'explicit reviewed exclusion required')
            policies[key]=None
    require(set(policies)==total,'every pair must have explicit reviewed policy')
    checked={k:v for k,v in policies.items() if v is not None}
    require(checked and ((end-start)*sub+1)*len(checked)<=2_000_000,'pair/sample budget or no checked pairs')
    return s,names,checked


def read_pose(path,s,names,spec_hash,role):
    require(path.stat().st_size<=128*1024**2,'pose bundle too large')
    d=json.loads(path.read_text())
    require(d['schema']=='coal-blender-proxy-v1' and d['spec_sha256']==spec_hash and d['source_sha256']==s[role+'_blend_sha256'] and d['role']==role,'pose provenance mismatch')
    require(d['hero_id']==s['hero_id'] and d['clip']==s['clip'] and d['objects']==names and d['axes']==s['axes'],'pose identity mismatch')
    frames=np.arange((s['end_frame']-s['start_frame'])*s['substeps']+1)/s['substeps']+s['start_frame']
    require(np.array_equal(np.asarray(d['frames'],float),frames),'sample grid mismatch')
    times=np.asarray(d['time_s'],float)
    require(times.shape==frames.shape and np.allclose(times,(frames-frames[0])/s['fps'],rtol=0,atol=1e-10),'timeline mismatch')
    m=np.asarray(d['matrices'],float)
    require(m.shape==(len(frames),len(names),4,4) and np.isfinite(m).all(),'matrix shape/finite')
    require(np.allclose(m[:,:,3,:],[0,0,0,1],rtol=0,atol=1e-8),'nonaffine matrix')
    r=m[:,:,:3,:3]; require(np.allclose(np.swapaxes(r,-1,-2)@r,np.eye(3),rtol=0,atol=1e-5) and np.allclose(np.linalg.det(r),1,rtol=0,atol=1e-5),'scaled/sheared/reflected proxy; bake dimensions in approved source')
    return frames,m


def native_scan(s, matrices, checked):
    require(importlib.metadata.version('coal')=='3.0.3','reviewed official coal==3.0.3 required')
    import coal
    types={'sphere':coal.Sphere,'box':coal.Box,'capsule':coal.Capsule}
    shapes=[types[p['shape']](*map(float,p['dimensions_m'])) for p in s['proxies']]
    pairs=list(checked); requests=[]
    for key in pairs:
        req=coal.CollisionRequest(); req.security_margin=checked[key]; requests.append(req)
    hits=np.zeros((len(matrices),len(pairs)),dtype=bool)
    for k,frame in enumerate(matrices):
        transforms=[]
        for mat in frame:
            tf=coal.Transform3s();tf.setRotation(np.ascontiguousarray(mat[:3,:3]));tf.setTranslation(np.ascontiguousarray(mat[:3,3]));transforms.append(tf)
        for j,(a,b) in enumerate(pairs):
            result=coal.CollisionResult()
            coal.collide(shapes[a],transforms[a],shapes[b],transforms[b],requests[j],result)
            hits[k,j]=bool(result.isCollision())
    return hits


def compare(before,after):
    require(before.shape==after.shape and before.ndim==2 and before.size and before.dtype==after.dtype==np.dtype(bool),'invalid collision arrays')
    require(not np.any(after & ~before),'new forbidden proxy contact')
    require(not np.any(after),'candidate retains forbidden proxy contacts')
    return {'baseline_violations':int(before.sum()),'candidate_violations':int(after.sum())}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('spec','baseline','candidate'):p.add_argument(n,type=Path)
    a=p.parse_args(); sh=sha(a.spec); s,names,pairs=load_spec(a.spec)
    hb,hc=sha(a.baseline),sha(a.candidate)
    f,b=read_pose(a.baseline,s,names,sh,'baseline');_,c=read_pose(a.candidate,s,names,sh,'candidate')
    before=native_scan(s,b,pairs);after=native_scan(s,c,pairs)
    result=compare(before,after)
    require(sha(a.spec)==sh and sha(a.baseline)==hb and sha(a.candidate)==hc,'source changed')
    print(json.dumps({'backend':'native-coal','version':'3.0.3','status':'sampled_proxy_gate_only','samples':len(f),'checked_pairs':len(pairs),**result}))

if __name__=='__main__':main()
