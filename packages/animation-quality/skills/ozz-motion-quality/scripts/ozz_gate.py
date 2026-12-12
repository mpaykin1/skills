"""Actual Ozz conversion + sampled native matrix parity; fail closed, never overwrite GLB."""
import argparse, hashlib, json, math, shlex, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np

def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(p):
    with Path(p).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def call(cmd,**kw):
    return subprocess.run([str(x) for x in cmd],check=True,text=True,capture_output=True,timeout=180,**kw).stdout

def parity(ref,base,cand,extent,protected,budget,anchor_budget):
    ref,base,cand=map(lambda a:np.asarray(a,float),(ref,base,cand))
    require(ref.shape==base.shape==cand.shape and ref.ndim==4 and ref.shape[-2:]==(4,4),'matrix shape mismatch')
    require(all(np.isfinite(a).all() and np.max(np.abs(a[...,3,:]-[0,0,0,1]))<1e-5 for a in (ref,base,cand)),'nonfinite or nonaffine matrix')
    extent=np.asarray(extent,float); require(extent.shape==(ref.shape[1],) and np.isfinite(extent).all() and np.all((extent>0)&(extent<=20)),'reviewed joint probe radius required')
    require(0<anchor_budget<=budget<=.005,'invalid error budgets')
    require(protected and all(type(i)==int and 0<=i<len(ref) for i in protected),'protected sample indices required')
    # For any local point in radius r: |delta translation| + r*||delta linear||_F bounds displacement.
    def err(a,b):
        d=a-b;return np.linalg.norm(d[...,:3,3],axis=-1)+extent[None,:]*np.linalg.norm(d[...,:3,:3],axis=(-2,-1))
    e0,e1,e2=err(base,ref),err(cand,ref),err(cand,base)
    for e in (e0,e1,e2):
        require(np.max(e)<=budget,'sampled model-space displacement budget exceeded')
        require(np.max(e[protected])<=anchor_budget,'protected pose/contact budget exceeded')
    return {'reference_baseline_max_m':float(e0.max()),'reference_candidate_max_m':float(e1.max()),'compression_delta_max_m':float(e2.max())}

def sample(exe,sk,an,t,names,parents):
    raw=call([exe,sk,an],input=str(len(t))+'\n'+'\n'.join(format(x,'.17g') for x in t)+'\n')
    lines=raw.splitlines();n,d=lines[0].split();n=int(n);d=float(d)
    require(n==len(names) and abs(d-t[-1])<=1e-6 and len(lines)==1+n+len(t),'native duration/count mismatch')
    info=[shlex.split(l) for l in lines[1:1+n]]
    require([a[0] for a in info]==names and [int(a[1]) for a in info]==parents,'joint hierarchy/order mismatch')
    arr=np.array([[float(x) for x in l.split()] for l in lines[1+n:]])
    require(arr.shape==(len(t),1+16*n) and np.array_equal(arr[:,0],t),'native sample grid mismatch')
    return arr[:,1:].reshape(len(t),n,4,4).swapaxes(-1,-2) # worker column-major

def convert(exe,source,folder,s,opt):
    folder.mkdir();cfg={'skeleton':{'filename':'skeleton.ozz','import':{'enable':True,'raw':False}},'animations':[{'clip':s['clip'],'filename':'clip.ozz','raw':False,'additive':False,'sampling_rate':s['fps'],'optimize':opt,'optimization_settings':{'tolerance':s['optimizer_tolerance_m'],'distance':s['optimizer_distance_m']}}]}
    c=folder/'config.json';c.write_text(json.dumps(cfg));call([exe,'--file='+str(source),'--config_file='+str(c)],cwd=folder)
    sk,an=folder/'skeleton.ozz',folder/'clip.ozz'
    require(all(p.is_file() and 0<p.stat().st_size<=64*1024**2 for p in (sk,an)),'missing/oversized native assets')
    require({p.name for p in folder.glob('*.ozz')}=={'skeleton.ozz','clip.ozz'},'unexpected output clips')
    return sk,an

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('glb','reference','spec','converter','sampler','output_dir'):p.add_argument(k,type=Path)
    a=p.parse_args();s=json.loads(a.spec.read_text());r=json.loads(a.reference.read_text())
    require(all(s.get(k) is True for k in ('rights_confirmed','source_pose_reviewed','mapping_reviewed','probe_coverage_reviewed','contacts_and_events_reviewed','cpu_runtime_reviewed')),'explicit review required')
    require(not a.output_dir.exists() and a.output_dir.parent.is_dir(),'new output directory required')
    require(a.glb.suffix.lower()=='.glb' and a.glb.stat().st_size<=256*1024**2 and a.reference.stat().st_size<=96*1024**2,'self-contained GLB and bounded reference required')
    files={'source_sha256':a.glb,'reference_sha256':a.reference,'converter_sha256':a.converter,'sampler_sha256':a.sampler}
    for k,f in files.items():require(sha(f)==s[k],'hash mismatch '+k)
    require(r['source_sha256']==s['source_sha256'] and r['hero_id']==s['hero_id'] and r['clip']==s['clip'] and r['space']=='ozz-model-metres-reviewed','reference provenance mismatch')
    require(isinstance(s['clip'],str) and s['clip'] and not any(x in s['clip'] for x in '*?'),'exact named clip required')
    t=np.asarray(r['times_s'],float);names=r['joint_names'];parents=r['joint_parents'];fps=float(s['fps']);sub=s['substeps']
    require(1<=len(names)<=256 and len(set(names))==len(names)==len(parents) and all(isinstance(k,str) and k for k in names),'joint map')
    require(all(type(j)==int and -1<=j<i for i,j in enumerate(parents)),'parent order')
    require(10<=fps<=120 and type(sub)==int and 2<=sub<=8 and t.ndim==1 and 2<=len(t)<=4801 and len(t)*len(names)<=240000 and np.isfinite(t).all() and t[0]==0 and np.allclose(np.diff(t),1/(fps*sub),rtol=0,atol=1e-8),'reference sample grid')
    require(0<float(s['optimizer_tolerance_m'])<=.005 and 0<float(s['optimizer_distance_m'])<=20,'reviewed optimizer parameters')
    require(type(s['protected_samples'])==list and all(type(i)==int and 0<=i<len(t) for i in s['protected_samples']),'invalid protected samples')
    protected=sorted(set(s['protected_samples'])|{0,len(t)-1})
    require(s['contact_mode'] in ('reviewed-protected-samples','no-ground-contact-confirmed') and (s['contact_mode']!='reviewed-protected-samples' or len(s['protected_samples'])>0),'explicit contact scope')
    source=a.glb.resolve();conv=a.converter.resolve();sampler=a.sampler.resolve()
    validator=Path(__file__).resolve().parents[2]/'animation-quality'/'scripts'/'gltf_gate.py'
    call([sys.executable,validator,'validate',source])
    with tempfile.TemporaryDirectory() as tmp:
        bsk,ban=convert(conv,source,Path(tmp)/'base',s,False);csk,can=convert(conv,source,Path(tmp)/'candidate',s,True)
        require(sha(bsk)==sha(csk),'skeleton changed');require(can.stat().st_size<ban.stat().st_size,'no clip byte savings')
        base=sample(sampler,bsk,ban,t,names,parents);cand=sample(sampler,csk,can,t,names,parents)
        metrics=parity(r['model_matrices'],base,cand,s['probe_radii_m'],protected,float(s['max_pose_error_m']),float(s['max_protected_error_m']))
        for k,f in files.items():require(sha(f)==s[k],'input changed '+k)
        metrics.update(baseline_bytes=ban.stat().st_size,candidate_bytes=can.stat().st_size)
        a.output_dir.mkdir();shutil.copyfile(csk,a.output_dir/'skeleton.ozz');shutil.copyfile(can,a.output_dir/'clip.ozz')
        print(json.dumps({'status':'candidate_only','backend':'native-ozz','metrics':metrics},allow_nan=False))
if __name__=='__main__':main()
