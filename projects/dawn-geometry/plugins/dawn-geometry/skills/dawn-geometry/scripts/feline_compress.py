"""Dispatch native Animation Quality Ozz/ACL alternatives on a reviewed feline pack.
Output is a separate candidate directory, never a replacement GLB or runtime codec.
"""
import argparse, hashlib, json, math, pathlib, shutil, subprocess, sys, tempfile
P=pathlib.Path

def need(ok,msg):
    if not ok: raise ValueError(msg)

def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def checked(ref,limit=256*1024*1024):
    p=P(ref['file']).resolve();need(p.is_file() and 0<p.stat().st_size<=limit,'missing/oversized input');need(sha(p)==ref['sha256'],'input hash mismatch: '+p.name);return p

def read(p):return json.loads(p.read_text(encoding='utf8'))

def contract(m,reference,spec):
    need(m.get('version')==1 and m.get('mesh')=='model.glb' and len(m.get('clips',[]))==1,'one Dawn GLB clip required')
    f=m.get('feline',{});c=m['clips'][0];n=len(c['frames']);fps=c['fps'];duration=c['duration'];sub=spec['substeps']
    need(f.get('schema')=='dawn-feline-contact-v1' and f.get('physicsAudit',{}).get('backend')=='mujoco' and f.get('kinematicAudit',{}).get('backend')=='pinocchio','prior native feline audits required')
    need(f['physicsAudit']['frames']==f['kinematicAudit']['frames']==n,'audit frame count')
    need(type(sub)==int and 2<=sub<=8 and 10<=fps<=120 and n>=2 and abs(duration-(n-1)/fps)<=1e-7,'clip timing')
    need(spec['hero_id']==m['assetId']==reference['hero_id'] and spec['clip']==c['name']==reference['clip'] and spec['fps']==fps,'identity/timing mismatch')
    t=reference['times_s'];need(len(t)==(n-1)*sub+1 and len(t)<=4801 and all(math.isfinite(v) and abs(v-i/(fps*sub))<=1e-8 for i,v in enumerate(t)),'reference timeline mismatch')
    need(all(abs(frame['t']-i/fps)<=1e-7 for i,frame in enumerate(c['frames'])),'baked timeline mismatch')
    # Protect EVERY native sample, including stance and events. No inferred contact intervals.
    need(spec['contact_mode']=='reviewed-protected-samples' and set(spec['protected_samples'])==set(range(len(t))) and len(spec['protected_samples'])==len(t),'protect every subframe')
    tol=float(f['toleranceM']);need(0<spec['max_protected_error_m']<=spec['max_pose_error_m']<=min(.005,tol/4),'feline displacement budget')
    need(all(isinstance(e.get('t'),(float,int)) and math.isfinite(e['t']) and 0<=e['t']<=duration for e in c.get('events',[])),'event time')
    return c

def run(recipe,out):
    r=read(recipe);need(r['schema']=='dawn-feline-compression-v1' and r['source_and_reference_reviewed'] is True and r['root_local_reviewed'] is True and r['all_joints_and_probes_reviewed'] is True,'reviewed input required')
    need(not out.exists() and out.parent.is_dir(),'new output directory required')
    manifest=checked(r['manifest'],96*1024*1024);model=checked(r['model']);ref=checked(r['reference'],96*1024*1024)
    need(model.name=='model.glb' and manifest.name=='manifest.json' and model.parent==manifest.parent and not out.resolve().is_relative_to(model.parent),'separate output, matching pack required')
    m=read(manifest);reference=read(ref);digest=sha(model)
    validation=m.get('delivery',{}).get('validation') or m.get('gltfValidation',{})
    # Require exact originally validated GLB; do not compress a derivative under a stale reference.
    need(not m.get('delivery') and validation.get('schema')=='dawn-khronos-v1' and validation.get('errors')==0 and validation.get('sha256')==digest,'original validated GLB required')
    need(reference['source_sha256']==digest,'reference source mismatch')
    choices=r['codecs'];need(isinstance(choices,dict) and bool(choices) and set(choices)<={'ozz','acl'},'select Ozz and/or ACL')
    root=P(r['animation_quality_root']).resolve()
    # All bridge/validator source dependencies must be identified and content checked.
    mandatory={'ozz-motion-quality/scripts/ozz_gate.py','animation-quality/scripts/gltf_gate.py'}
    if 'acl' in choices:mandatory.add('acl-motion-quality/scripts/acl_gate.py')
    deps=r['bridge_sha256'];need(mandatory<=set(deps),'bridge dependency hashes required')
    def checkdeps():
        for rel,h in deps.items():
            p=(root/rel).resolve();need(p.is_relative_to(root),'dependency path escape');checked({'file':str(p),'sha256':h},4*1024*1024)
    checkdeps();base=None;prepared=[]
    for codec,opt in choices.items():
        specpath=checked(opt['spec'],1024*1024);spec=read(specpath);c=contract(m,reference,spec)
        need(spec['source_sha256']==digest and spec['reference_sha256']==sha(ref),'codec reference hash mismatch')
        same={k:spec[k] for k in ('source_sha256','reference_sha256','hero_id','clip','fps','substeps','probe_radii_m','max_pose_error_m','max_protected_error_m','protected_samples','contact_mode')}
        need(base is None or same==base,'codec comparison requires same source/grid/budgets');base=same
        keys=['converter','sampler'] if codec=='ozz' else ['local_tracks','worker']
        paths=[checked(opt[k]) for k in keys]
        prepared.append((codec,opt,specpath,paths))
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        stage=P(tmp)/'candidates';stage.mkdir();results={}
        for codec,opt,specpath,paths in prepared:
            dest=stage/codec;script=root/f'{codec}-motion-quality/scripts/{codec}_gate.py'
            args=[model,ref,specpath,*paths,dest] if codec=='ozz' else [model,ref,paths[0],specpath,paths[1],dest]
            p=subprocess.run([sys.executable,str(script),*[str(x) for x in args]],check=True,capture_output=True,text=True,timeout=600)
            response=json.loads(p.stdout);need(response.get('status')=='candidate_only' and response.get('backend')=='native-'+codec,'native candidate required')
            expected={'skeleton.ozz','clip.ozz'} if codec=='ozz' else {'clip.acl','mapping.json'}
            need({f.name for f in dest.iterdir()}==expected and all(f.is_file() and not f.is_symlink() and f.stat().st_size>0 for f in dest.iterdir()),'unexpected codec outputs')
            results[codec]={'files':{f.name:{'sha256':sha(f),'bytes':f.stat().st_size} for f in sorted(dest.iterdir())},'nativeMetrics':response.get('metrics')}
            checked(opt['spec']);[checked(opt[k]) for k in (['converter','sampler'] if codec=='ozz' else ['local_tracks','worker'])]
        checkdeps();[checked(r[k]) for k in ('manifest','model','reference')]
        record={'schema':'dawn-feline-codec-candidates-v1','assetId':m['assetId'],'sourceRigSha256':m['source_sha256'],'sourceGLBSha256':digest,'sourceManifestSha256':sha(manifest),'referenceSha256':sha(ref),'clip':c['name'],'fps':c['fps'],'durationS':c['duration'],'loop':c['loop'],'events':c.get('events',[]),'allSubframesProtected':True,'candidates':results,'runtimeVerified':False,'visualApproval':False,'selectedCodec':None}
        (stage/'candidate.json').write_text(json.dumps(record,ensure_ascii=False,allow_nan=False),encoding='utf8');stage.rename(out)
    return record

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('recipe',type=P);p.add_argument('output',type=P);a=p.parse_args();print(json.dumps(run(a.recipe,a.output),allow_nan=False))
