"""Optional offline Bloodshot visual comparison adapter for the EXISTING META dispatcher.
Requires a separately verified Bloodshot executable, exact frame/asset hashes and
host-rendered images with the same camera, view transform, time, and lighting.
Never treats visual similarity as geometry, animation, collision or release approval.
"""
import argparse, hashlib, json, math, subprocess
from pathlib import Path

def hash_file(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def checked(root, entry):
    raw = Path(entry['path'])
    if raw.is_absolute(): raise ValueError('relative path required')
    p=(root/raw).resolve(strict=True)
    if not p.is_relative_to(root) or not p.is_file() or p.stat().st_size == 0:
        raise ValueError('input outside staging or empty')
    if hash_file(p)!=entry['sha256']:
        raise ValueError('input hash mismatch: '+raw.name)
    return p

def run_measure(exe, manifest, root, out):
    root=Path(root).resolve(strict=True); out=Path(out).resolve()
    if not out.is_relative_to(root): raise ValueError('output outside staging')
    if manifest.get('schema')!='meta.bloodshot.frames.v1': raise ValueError('wrong schema')
    # Render receipt links the exact model source, camera settings and tested frames.
    source=checked(root,manifest['source']); cand=checked(root,manifest['candidate'])
    camera=checked(root,manifest['camera_receipt'])
    c=json.loads(camera.read_text())
    if c.get('source_sha256')!=hash_file(source) or c.get('candidate_sha256')!=hash_file(cand):
        raise ValueError('camera receipt asset identity mismatch')
    if not c.get('camera') or not c.get('engine'): raise ValueError('missing render setup')
    exe=Path(exe).resolve(strict=True)
    if hash_file(exe)!=manifest['executable_sha256']: raise ValueError('unapproved executable')
    version=subprocess.run([str(exe),'--version'],check=True,capture_output=True,text=True,timeout=15).stdout.strip()
    if version!='bloodshot 0.1.1': raise ValueError('unsupported version; add independent qualification')
    views=manifest['views']; names=[v['name'] for v in views]
    if len(names)<3 or len(names)!=len(set(names)) or not {'front','side','top'}<=set(names):
        raise ValueError('front/side/top required at minimum')
    if set(names)!=set(c['camera']): raise ValueError('camera coverage mismatch')
    results=[]
    for v in views:
        a=checked(root,v['reference']); b=checked(root,v['candidate'])
        if a==b: raise ValueError('distinct captured frames required')
        proc=subprocess.run([str(exe),'measure','compare',str(a),str(b),'--json'],
                            check=True,capture_output=True,text=True,timeout=60,cwd=root)
        d=json.loads(proc.stdout)
        vals={k:d[k] for k in ('mae','max_err','iou','subject_mae')}
        if not all(type(x) in (int,float) and math.isfinite(x) for x in vals.values()):
            raise ValueError('invalid metric')
        if d.get('resized') is not False or d['width']!=d['ren_orig_w'] or d['height']!=d['ren_orig_h']:
            raise ValueError('image dimensions differ; not aligned')
        if not (0<=vals['iou']<=1 and 0<=vals['mae']<=255 and 0<=vals['max_err']<=255):
            raise ValueError('metric outside range')
        results.append({'view':v['name'],'reference_sha256':hash_file(a),'candidate_sha256':hash_file(b),**vals})
    exact=all(x['max_err']==0 and x['mae']==0 and x['iou']==1 for x in results)
    receipt={'schema':'meta.bloodshot.measure.v1','engine_version':version,
             'executable_sha256':hash_file(exe),'source_sha256':hash_file(source),'candidate_sha256':hash_file(cand),
             'camera_receipt_sha256':hash_file(camera),'views':results,
             'exact_compared_frames':exact,
             'status':'exact_compared_frames' if exact else 'HOLD_VISUAL_REVIEW',
             'limitations':['host-provided same-camera renders; no independent trust in host metadata',
              'no full 3D surface, rig, animation, collision, runtime, performance or production authorisation'],
             'release_gate':'not_evaluated'}
    out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists(): raise ValueError('refuse to overwrite evidence')
    out.write_text(json.dumps(receipt,indent=2)+'\n')
    return receipt

def make_adapter(exe,root,manifest,out):
    """Use only as a read-only evidence step. The dispatcher saves the receipt,
    not the model; a rejected comparison is evidence too, never a release pass."""
    def adapter(project, phase, proposal):
        if Path(project['staging']).resolve()!=Path(root).resolve():
            raise ValueError('staging identity changed')
        if phase=='assess':
            return {'task':'compare rendered source and candidate','target':'bloodshot-visual-evidence','priority':20}
        r=run_measure(exe,manifest,root,out)
        return {'validated':True,'artifacts':[str(Path(out).resolve())],'visual_status':r['status']}
    return adapter

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--exe',required=True); p.add_argument('--root',type=Path,required=True)
    p.add_argument('--manifest',type=Path,required=True); p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    r=run_measure(a.exe,json.loads(a.manifest.read_text()),a.root,a.out)
    print(json.dumps(r))
    raise SystemExit(0 if r['exact_compared_frames'] else 2)
