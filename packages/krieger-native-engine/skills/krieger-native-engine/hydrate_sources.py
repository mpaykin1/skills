#!/usr/bin/env python3
"""Verify bundled Git blobs, or retrieve explicitly selected pinned source repos.
No build, install script, or third-party program is automatically executed.
"""
import argparse, hashlib, json, pathlib, re, subprocess, sys, tempfile, os
ROOT=pathlib.Path(__file__).resolve().parent
LOCK=json.loads((ROOT/'OPEN_SOURCE_LOCK.json').read_text())
def blob(p):
    b=p.read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def verify():
    for f in LOCK['bundled']:
        p=ROOT/f['path']
        if not p.is_file() or blob(p)!=f['blob']:raise SystemExit('Bundled source mismatch: '+f['path'])
    print(f"Verified {len(LOCK['bundled'])} bundled blobs")
def git(*args):
    return subprocess.check_output(['git',*map(str,args)],text=True,stderr=subprocess.STDOUT).strip()
def retrieve(src,dest):
    repo,rev=src['repo'],src['commit'];name=src['id']
    if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',repo) or not re.fullmatch(r'[0-9a-f]{40}',rev):raise ValueError('Invalid source lock')
    if not re.fullmatch(r'[A-Za-z0-9_-]+',name):raise ValueError('Invalid source ID')
    target=dest/name
    if target.exists():
        if git('-C',target,'rev-parse','HEAD')!=rev or git('-C',target,'status','--porcelain'):raise RuntimeError(f'{target} is not clean at pinned commit')
        return
    # staging stays separate from existing working source and contains no executed project code
    with tempfile.TemporaryDirectory(prefix='.hydrate-',dir=dest) as tmp:
        stage=pathlib.Path(tmp)/'repo';stage.mkdir()
        git('-C',stage,'init','--quiet');git('-C',stage,'remote','add','origin','https://github.com/'+repo+'.git')
        git('-C',stage,'-c','protocol.file.allow=never','fetch','--no-tags','--depth=1','origin',rev)
        git('-C',stage,'-c','core.hooksPath=/dev/null','checkout','--detach','--quiet',rev)
        if git('-C',stage,'rev-parse','HEAD')!=rev:raise RuntimeError('Commit mismatch')
        os.rename(stage,target)
    print('Retrieved',name,rev,'— source only; license/build/integration pending')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--verify',action='store_true');p.add_argument('--list',action='store_true');p.add_argument('--fetch',nargs='+');p.add_argument('--dest',type=pathlib.Path);a=p.parse_args()
    if not (a.verify or a.list or a.fetch):p.error('choose --verify, --list or --fetch ID ... --dest PATH')
    if a.verify:verify()
    if a.list:
        for s in LOCK['sources']:print(s['id'],s['commit'],s['role'])
    if a.fetch:
        if not a.dest:p.error('--dest required')
        by={s['id']:s for s in LOCK['sources']};unknown=set(a.fetch)-set(by)
        if unknown:p.error('Unknown/excluded source: '+','.join(sorted(unknown)))
        a.dest.mkdir(parents=True,exist_ok=True)
        for key in a.fetch:retrieve(by[key],a.dest)
