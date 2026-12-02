#!/usr/bin/env python3
"""Offline, conservative manifest audit and missing-file recovery (stdlib only)."""
import argparse, hashlib, json, re, shutil, sys, os
from pathlib import Path, PurePosixPath

def load_manifest(file):
    data=json.loads(Path(file).read_text(encoding='utf-8'))
    rows=data['files']; seen=set(); out=[]
    if not isinstance(rows,list) or not rows: raise ValueError('empty manifest')
    for row in rows:
        name,h=row['path'],row['sha256']; p=PurePosixPath(name)
        if not name or '\\' in name or ':' in name or p.is_absolute() or p.as_posix()!=name or any(s in ('..','.git') for s in p.parts) or name.casefold() in seen: raise ValueError('unsafe or duplicate path: '+name)
        if not re.fullmatch('[0-9a-fA-F]{64}',h): raise ValueError('invalid SHA256: '+name)
        seen.add(name.casefold()); out.append((name,h.lower()))
    return out

def safe(root,name):
    p=root
    for part in PurePosixPath(name).parts:
        if p.is_dir() and any(x.name.casefold()==part.casefold() and x.name!=part for x in p.iterdir()): raise ValueError('case collision: '+name)
        p=p/part
        if p.is_symlink(): raise ValueError('symlink: '+name)
    return p

def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()

def state(p,h):
    if not p.exists(): return 'missing_files'
    if not p.is_file(): return 'not_regular_file'
    return 'match' if sha(p)==h else 'hash_mismatch'

def main():
    parser=argparse.ArgumentParser(); parser.add_argument('mode',choices=['audit','restore']); parser.add_argument('--manifest',required=True); parser.add_argument('--target',required=True); parser.add_argument('--source'); a=parser.parse_args()
    target=Path(a.target).resolve(strict=True); rows=load_manifest(a.manifest)
    if not target.is_dir(): raise ValueError('target must be a directory')
    source=Path(a.source).resolve(strict=True) if a.source else None
    if a.mode=='restore' and (source is None or not source.is_dir() or source==target or source in target.parents or target in source.parents): raise ValueError('separate original source directory required')
    results=[]; planned=[]
    for name,h in rows:
        dst=safe(target,name); status=state(dst,h); results.append({'path':name,'status':status})
        if a.mode=='restore' and status=='missing_files':
            src=safe(source,name)
            if state(src,h)=='match': planned.append((src,dst,h,results[-1]))
            else: results[-1]['status']='source_unavailable'
    # Only copy verified original bytes, never overwrite or follow symlinks.
    for src,dst,h,row in planned:
        dst=safe(target,row['path']); dst.parent.mkdir(parents=True,exist_ok=True)
        if state(dst,h)!='missing_files': raise ValueError('target changed: '+row['path'])
        data=src.read_bytes()
        if hashlib.sha256(data).hexdigest()!=h: raise ValueError('source changed: '+row['path'])
        with dst.open('xb') as f: f.write(data)
        row['status']='restored' if sha(dst)==h else 'hash_mismatch'
    complete=all(r['status'] in ('match','restored') for r in results)
    print(json.dumps({'manifest_complete':complete,'runtime':'runtime_unverified','files':results},ensure_ascii=False,indent=2)); return 0 if complete else 1

if __name__=='__main__':
    try: sys.exit(main())
    except (OSError,ValueError,KeyError,TypeError) as e: print(str(e),file=sys.stderr); sys.exit(2)
