"""Run Bloodshot picture-health QA; an effect-specific warning never proves physical freeze."""
import argparse, json, math, subprocess
from pathlib import Path
from bloodshot_measure import checked,hash_file

def temporal(exe,root,manifest,out):
    root=Path(root).resolve(strict=True); out=Path(out).resolve()
    if not out.is_relative_to(root) or out.exists(): raise ValueError('unsafe receipt path')
    if manifest.get('schema')!='meta.bloodshot.temporal.v1': raise ValueError('wrong schema')
    fps=manifest['fps']
    if type(fps) not in (int,float) or not math.isfinite(fps) or not 0<fps<=240: raise ValueError('bad fps')
    if manifest.get('timing') not in ('exact_constant_rate','nominal_diagnostic_only'): raise ValueError('missing measured timing')
    files=[checked(root,x) for x in manifest['frames']]
    if len(files)<3 or len(files)>300 or len(files)!=len(set(files)): raise ValueError('invalid frame coverage')
    # CLI scans sorted directory; require that the manifest is precisely its image sequence.
    folder=files[0].parent
    actual=sorted(p.resolve() for p in folder.iterdir() if p.suffix.lower() in ('.png','.jpg','.jpeg'))
    if actual!=files: raise ValueError('frame order, location or coverage mismatch')
    exe=Path(exe).resolve(strict=True)
    if hash_file(exe)!=manifest['executable_sha256']: raise ValueError('unapproved executable')
    if subprocess.run([str(exe),'--version'],check=True,capture_output=True,text=True,timeout=15).stdout.strip()!='bloodshot 0.1.1': raise ValueError('unsupported version')
    args=[str(exe),'qa','--frames',str(folder),'--fps',str(fps),'--flicker','--strict-health','--json']
    if manifest.get('cyclic') is True: args+=['--seam']
    p=subprocess.run(args,capture_output=True,text=True,timeout=120,cwd=root)
    if p.returncode not in (0,1): raise RuntimeError('Bloodshot execution failed')
    q=json.loads(p.stdout); pic=q['picture']
    if pic['frames']!=len(files) or not isinstance(pic['frozen_spans'],list): raise ValueError('QA coverage mismatch')
    receipt={'schema':'meta.bloodshot.temporal-receipt.v1','executable_sha256':hash_file(exe),
     'sequence_sha256':hash_file_list(files),'frames':len(files),'fps':fps,'timing':manifest['timing'],
     'status':'HOLD_EFFECT_OR_ANIMATION_REVIEW' if p.returncode or not q['passed'] or manifest['timing']!='exact_constant_rate' else 'diagnostic_pass',
     'frozen_spans':pic['frozen_spans'],'warning_count':pic['warning_count'],'flash_violations':pic['flash_violations'],
     'flicker':q.get('flicker'),'seam_metrics':{k:v for k,v in (q.get('seam') or {}).items() if k not in ('a','b')},
     'release_gate':'not_evaluated','limitations':'Global pixel thresholds can flag subtle local motion; confirm effect region, source motion and world state. Never generate replacement body motion.'}
    out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(receipt,indent=2)+'\n')
    return receipt

def hash_file_list(files):
    import hashlib
    return hashlib.sha256(''.join(hash_file(p) for p in files).encode()).hexdigest()
if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--exe',required=True);p.add_argument('--root',required=True,type=Path);p.add_argument('--manifest',required=True,type=Path);p.add_argument('--out',required=True,type=Path)
    a=p.parse_args();r=temporal(a.exe,a.root,json.loads(a.manifest.read_text()),a.out);print(json.dumps(r));raise SystemExit(0 if r['status']=='diagnostic_pass' else 2)
