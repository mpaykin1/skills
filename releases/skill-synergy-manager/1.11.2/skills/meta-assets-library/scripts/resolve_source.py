#!/usr/bin/env python3
"""Resolve an indexed public source from a trusted checkout; never execute it."""
import argparse,hashlib,json
from pathlib import Path,PurePosixPath
def resolve(root,index,producer,name):
    root=Path(root).resolve()
    matches=[x for x in index["records"] if x["producer"]==producer and x["path"]==name]
    if len(matches)!=1: raise ValueError("missing or ambiguous source")
    r=matches[0]; p=PurePosixPath(r["path"])
    if p.is_absolute() or ".." in p.parts or p.parts[:2]!=("packages",producer): raise ValueError("unsafe path")
    f=root.joinpath(*p.parts)
    if not f.resolve().is_relative_to(root) or any(q.is_symlink() for q in [f,*f.parents] if q!=root and q.is_relative_to(root)): raise ValueError("unsafe source")
    data=f.read_bytes()
    h=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
    if len(data)!=r["bytes"] or h!=r["git_blob_sha1"]: raise ValueError("source mismatch")
    return f
if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("producer");p.add_argument("path");p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[2]);a=p.parse_args()
    print(resolve(a.root,json.loads((a.root/"meta-assets/source-index.json").read_text()),a.producer,a.path))
