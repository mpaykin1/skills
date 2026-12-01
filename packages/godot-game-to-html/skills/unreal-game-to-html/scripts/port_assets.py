#!/usr/bin/env python3
"""Read-only game inventory; copy portable source assets and optional verified PNG optimization."""
import argparse, hashlib, json, os, shutil, subprocess, tempfile
from pathlib import Path
from collections import Counter

SKIP={'.git','node_modules','intermediate','saved','deriveddatacache','binaries','.godot','library','temp','obj'}
PORTABLE={'.glb','.gltf','.bin','.fbx','.blend','.obj','.mtl','.png','.jpg','.jpeg','.tga','.exr','.hdr','.webp','.ktx2','.dds','.wav','.ogg','.opus','.mp3','.flac','.json','.csv','.txt','.md','.h','.hpp','.cpp','.cs','.gd','.usf','.ush','.ini','.uproject','.uplugin','.gltf','.bin'}

def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()

def lfs(p):
    with p.open('rb') as f:return f.read(43).startswith(b'version https://git-lfs.github.com/spec/v1')

def lossless_png(p):
    tool=shutil.which('oxipng')
    if not tool:return 'oxipng unavailable'
    try:from PIL import Image
    except ImportError:return 'Pillow unavailable'
    def signature(path):
        with Image.open(path) as im:
            if getattr(im,'n_frames',1)!=1 or im.mode not in ('RGB','RGBA','L','LA','P') or im.info.get('bits',8)>8:raise ValueError('protected PNG format')
            return im.size,im.mode,im.tobytes(),im.getpalette(),dict(im.info)
    try:
        with tempfile.TemporaryDirectory(dir=p.parent) as d:
            candidate=Path(d)/p.name;shutil.copy2(p,candidate)
            subprocess.run([tool,'-o','4','--',str(candidate)],check=True,timeout=180,capture_output=True)
            if candidate.stat().st_size<p.stat().st_size and signature(candidate)==signature(p):
                os.replace(candidate,p);return 'accepted exact'
    except (ValueError,OSError,subprocess.SubprocessError):return 'rejected'
    return 'unchanged'

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('source',type=Path);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--copy-assets',action='store_true');ap.add_argument('--lossless-png',action='store_true');a=ap.parse_args()
    src=a.source.resolve(strict=True);out=a.out.resolve();root=src if src.is_dir() else src.parent
    if out==root or root in out.parents or out in root.parents:ap.error('Source and output must be disjoint')
    if out.exists() and any(out.iterdir()):ap.error('Output must be empty')
    out.mkdir(parents=True,exist_ok=True)
    records=[];counts=Counter();bytes_by=Counter();seen={};total=unique=delivered=0
    paths=[src] if src.is_file() else root.rglob('*')
    for p in paths:
        if p.is_symlink() or not p.is_file():continue
        rel=p.relative_to(root)
        if any(x.lower() in SKIP for x in rel.parts[:-1]):continue
        size=p.stat().st_size;digest=sha(p);ext=p.suffix.lower();pointer=lfs(p);total+=size;counts[ext]+=1;bytes_by[ext]+=size
        if digest not in seen:unique+=size;seen[digest]=str(rel)
        rec={'path':rel.as_posix(),'bytes':size,'sha256':digest,'lfs_pointer':pointer,'duplicate_of':seen[digest] if seen[digest]!=str(rel) else None}
        if (a.copy_assets or a.lossless_png) and not pointer and (ext in PORTABLE or p.name.lower().startswith(('license','copying','notice'))):
            q=out/'assets'/rel;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q)
            if a.lossless_png and ext=='.png':rec['png_status']=lossless_png(q)
            rec.update(derivative_bytes=q.stat().st_size,derivative_sha256=sha(q));delivered+=q.stat().st_size
        records.append(rec)
    result={'source':str(src),'source_bytes_scanned':total,'unique_bytes_theoretical':unique,'copied_bytes':delivered,'counts':dict(counts),'bytes_by_extension':dict(bytes_by),'unresolved_lfs':sum(x['lfs_pointer'] for x in records),'files':records,'gameplay_ported':False}
    (out/'asset_inventory.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k!='files'},ensure_ascii=False))
if __name__=='__main__':main()
