"""Required real Khronos CPU validation; no validation report files."""
import argparse, hashlib, json, os, pathlib, shutil, subprocess
from collections import Counter
VERSION='2.0.0-dev.3.10'

def validate(model, package=None, node=None, strict=False):
    model=pathlib.Path(model).resolve()
    package=package or os.environ.get('DAWN_GLTF_VALIDATOR_PACKAGE')
    if not package: raise RuntimeError('set DAWN_GLTF_VALIDATOR_PACKAGE to verified installed gltf-validator package')
    node=shutil.which(node or os.environ.get('DAWN_NODE','node'))
    if not node: raise RuntimeError('Node.js unavailable')
    if not model.is_file() or not 20<=model.stat().st_size<=128*1024*1024: raise ValueError('GLB size')
    digest=hashlib.sha256(model.read_bytes()).hexdigest()
    runner=pathlib.Path(__file__).with_name('khronos_validate.cjs')
    result=subprocess.run([node,str(runner),str(model),str(pathlib.Path(package).resolve())],capture_output=True,text=True,timeout=120)
    if result.returncode: raise RuntimeError('Khronos: '+(result.stderr or result.stdout)[-1200:])
    d=json.loads(result.stdout)
    if d.get('schema')!='dawn-khronos-v1' or d.get('validatorVersion')!=VERSION or d.get('errors')!=0 or d.get('sha256')!=digest or hashlib.sha256(model.read_bytes()).hexdigest()!=digest: raise ValueError('validator output or GLB bytes mismatch')
    w=d.get('warnings');n=d.get('warningCount')
    if not isinstance(w,list) or type(n)!=int or n!=len(w) or any(not isinstance(x,list) or len(x)!=2 or any(not isinstance(y,str) for y in x) for x in w): raise ValueError('warning data mismatch')
    if strict and n: raise ValueError('strict Khronos: warnings present')
    return d

def no_new_warnings(before,after):
    if Counter(map(tuple,after['warnings']))-Counter(map(tuple,before['warnings'])): raise ValueError('new Khronos warnings')

def compact(d):
    return {k:d[k] for k in ('schema','validatorVersion','sha256','errors','warningCount')}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('glb',type=pathlib.Path);p.add_argument('--package');p.add_argument('--node');p.add_argument('--strict',action='store_true');a=p.parse_args();print(json.dumps(compact(validate(a.glb,a.package,a.node,a.strict))))
