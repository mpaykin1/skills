"""Native ACL candidate; independent Ozz model-space parity and immutable source."""
import argparse,json,sys,tempfile,subprocess,shutil
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'ozz-motion-quality'/'scripts'))
from ozz_gate import require,sha,parity

def model(trs,parents):
    a=np.asarray(trs,float)
    require(a.ndim==3 and a.shape[-1]==10 and a.shape[1]==len(parents) and np.isfinite(a).all(),'invalid TRS')
    require(np.max(abs(np.linalg.norm(a[...,:4],axis=-1)-1))<=1e-5,'nonunit quaternion')
    require(np.all((a[...,7:]>0)&(a[...,7:]<=10)),'unsupported scale')
    # Restrict to uniform local scale: ACL QVV hierarchy must not introduce shear.
    require(np.max(abs(a[...,7:]-a[...,7:8]))<=1e-6,'nonuniform scale unsupported')
    n,j,_=a.shape
    mat=np.broadcast_to(np.eye(4),(n,j,4,4)).copy()
    mat[...,:3,:3]=Rotation.from_quat(a[...,:4].reshape(-1,4)).as_matrix().reshape(n,j,3,3)*a[...,None,7:]
    mat[...,:3,3]=a[...,4:7]
    for k,p in enumerate(parents):
        require(type(p)==int and -1<=p<k,'invalid parent')
        if p>=0:mat[:,k]=mat[:,p]@mat[:,k]
    return mat

def check(ref,base,decoded,parents,radii,protected,budget,anchor):
    return parity(ref,model(base,parents),model(decoded,parents),radii,protected,budget,anchor)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('glb','reference','local_tracks','spec','worker','output_dir'):p.add_argument(name,type=Path)
    a=p.parse_args();require(a.spec.stat().st_size<=1024**2 and a.reference.stat().st_size<=96*1024**2 and a.local_tracks.stat().st_size<=96*1024**2,'oversized input');s=json.loads(a.spec.read_text());r=json.loads(a.reference.read_text());l=json.loads(a.local_tracks.read_text())
    require(all(s.get(k) is True for k in ('rights_confirmed','source_pose_reviewed','mapping_reviewed','probe_coverage_reviewed','contacts_and_events_reviewed','cpu_runtime_reviewed','solid_motion_reviewed','acl_uniform_scale_reviewed')),'required approvals missing')
    require(not a.output_dir.exists() and a.output_dir.parent.is_dir(),'new output directory required')
    files={'source_sha256':a.glb,'reference_sha256':a.reference,'local_tracks_sha256':a.local_tracks,'worker_sha256':a.worker}
    for k,f in files.items():require(f.is_file() and sha(f)==s[k],'hash mismatch '+k)
    require(a.glb.suffix.lower()=='.glb' and a.reference.stat().st_size<=96*1024**2 and a.local_tracks.stat().st_size<=96*1024**2,'unsupported input')
    for z in (r,l):
        require(all(z[k]==s[k] for k in ('source_sha256','hero_id','clip')) and z['space']=='ozz-model-metres-reviewed','source mapping mismatch')
    names=r['joint_names'];parents=r['joint_parents'];t=np.asarray(r['times_s'],float);fps=float(s['fps']);sub=s['substeps']
    require(1<=len(names)<=256 and len(set(names))==len(names)==len(parents) and all(isinstance(k,str) and k for k in names),'joint map')
    require(l['joint_names']==names and l['joint_parents']==parents and np.array_equal(l['times_s'],t),'local tracks mapping/timeline mismatch')
    require(10<=fps<=120 and type(sub)==int and 2<=sub<=8 and t.ndim==1 and 2<=len(t)<=4801 and len(t)*len(names)<=240000 and (len(t)-1)%sub==0 and np.isfinite(t).all() and t[0]==0 and np.allclose(np.diff(t),1/(fps*sub),rtol=0,atol=1e-8),'invalid sample grid')
    base=np.asarray(l['local_trs_xyzw_t_s'],float);require(base.shape==(len(t),len(names),10),'invalid local TRS shape')
    ref=np.asarray(r['model_matrices'],float);bm=model(base,parents)
    require(type(s['protected_samples'])==list and all(type(i)==int and 0<=i<len(t) for i in s['protected_samples']),'invalid protected samples')
    radii=np.asarray(s['probe_radii_m'],float);protected=sorted(set(s['protected_samples'])|{0,len(t)-1});budget=float(s['max_pose_error_m']);anchor=float(s['max_protected_error_m']);precision=float(s['acl_precision_m'])
    require(0<precision<=budget and s['contact_mode'] in ('reviewed-protected-samples','no-ground-contact-confirmed') and (s['contact_mode']!='reviewed-protected-samples' or len(s['protected_samples'])>0),'contact scope or precision')
    parity(ref,bm,bm,radii,protected,budget,anchor)
    subprocess.run([sys.executable,str(root/'animation-quality'/'scripts'/'gltf_gate.py'),'validate',str(a.glb.resolve())],check=True,timeout=180,capture_output=True)
    # Native worker receives CFR key samples; independent reference includes subframes.
    keys=base[::sub];parts=[f'{len(names)} {len(keys)} {len(t)} {fps:.17g} {precision:.17g}']
    for j in range(len(names)):
        parts.append(f'{parents[j]} {radii[j]:.17g}');parts.extend(' '.join(format(v,'.17g') for v in row) for row in keys[:,j])
    parts.extend(format(v,'.17g') for v in t)
    with tempfile.TemporaryDirectory() as tmp:
        out=Path(tmp)/'clip.acl';res=subprocess.run([str(a.worker.resolve()),str(out)],input='\n'.join(parts)+'\n',text=True,capture_output=True,check=True,timeout=180)
        lines=res.stdout.splitlines();require(len(lines)==len(t)+1,'native sample count');n,d,size=lines[0].split();require(int(n)==len(names) and abs(float(d)-t[-1])<=1e-5 and out.is_file() and int(size)==out.stat().st_size,'native duration/size mismatch')
        data=np.array([[float(v) for v in line.split()] for line in lines[1:]])
        require(data.shape==(len(t),1+10*len(names)) and np.array_equal(data[:,0],t),'native grid mismatch')
        metrics=check(ref,base,data[:,1:].reshape(base.shape),parents,radii,protected,budget,anchor)
        raw_bytes=keys.size*4; require(0<out.stat().st_size<raw_bytes,'no savings versus raw float32 TRS')
        for k,f in files.items():require(sha(f)==s[k],'input changed '+k)
        # Mapping is required for runtime and must travel with clip. Not a replacement GLB.
        a.output_dir.mkdir();shutil.copyfile(out,a.output_dir/'clip.acl')
        mapping={'source_sha256':s['source_sha256'],'hero_id':s['hero_id'],'clip':s['clip'],'joint_names':names,'joint_parents':parents,'fps':fps,'duration_s':float(t[-1]),'clip_sha256':sha(out)}
        (a.output_dir/'mapping.json').write_text(json.dumps(mapping,ensure_ascii=False,allow_nan=False))
        print(json.dumps({'status':'candidate_only','backend':'native-acl','raw_trs_bytes':raw_bytes,'acl_clip_bytes':out.stat().st_size,'metrics':metrics},allow_nan=False))
if __name__=='__main__':main()
