#!/usr/bin/env python3
"""Inventory a local Godot/Unity checkout; stage only explicitly reviewed bytes.
Never execute source projects. Canonical META packer is supplied by caller.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys
from pathlib import Path, PurePosixPath

MAX_FILE=32*1024*1024
MAX_FILES=10000
IGNORE={'.git','.godot','library','temp','obj','logs','node_modules','build','builds','__pycache__'}
ROUTES={
 'shader': ['game-style-forge','living-image-animator'],
 'logic': ['meta-game-fusion','meta-game-repair'],
 'model': ['blender-model-animation-enhancer','sprite-stacking-asset-forge'],
 'animation': ['animation-quality','hero-animator'],
 'scene': ['meta-game-fusion','game-style-forge'],
 'texture': ['game-style-forge','sprite-stacking-asset-forge'],
 'material': ['game-style-forge'],
}
EXT={'.gd':'logic','.cs':'logic','.gdshader':'shader','.gdshaderinc':'shader',
 '.shader':'shader','.hlsl':'shader','.cginc':'shader','.compute':'shader',
 '.glsl':'shader','.vert':'shader','.frag':'shader','.tscn':'scene','.unity':'scene',
 '.prefab':'scene','.tres':'material','.mat':'material','.anim':'animation',
 '.controller':'animation','.glb':'model','.gltf':'model','.fbx':'model',
 '.obj':'model','.blend':'model','.png':'texture','.jpg':'texture','.jpeg':'texture',
 '.webp':'texture','.exr':'texture','.ktx2':'texture'}
ALLOWED={'MIT','BSD-2-Clause','BSD-3-Clause','Apache-2.0','ISC','CC0-1.0','CC-BY-4.0','LicenseRef-OwnerAuthorized'}
def sha(b):return hashlib.sha256(b).hexdigest()
def safe(n):
 if not isinstance(n,str) or not n or ':' in n or '\\' in n or any(ord(c)<32 for c in n):raise ValueError('unsafe path')
 p=PurePosixPath(n)
 if p.is_absolute() or '..' in p.parts or p.as_posix()!=n or n=='.': raise ValueError('unsafe path')
 return p
def read(root,n):
 p=root.joinpath(*safe(n).parts)
 if any(x.is_symlink() for x in (p,*p.parents) if x==root or root in x.parents):raise ValueError('symlink: '+n)
 if not p.is_file() or p.stat().st_size>MAX_FILE:raise ValueError('missing/oversized file: '+n)
 return p.read_bytes()
def signals(b):
 s=b.decode('utf-8',errors='replace').lower()
 if 'permission is hereby granted, free of charge' in s and 'the above copyright notice' in s:return 'MIT-candidate'
 if 'unity companion license' in s:return 'Unity-Companion-restricted'
 if 'apache license' in s and 'version 2.0' in s:return 'Apache-2.0-candidate'
 if 'gnu general public license' in s:return 'copyleft-review'
 if 'creativecommons.org/publicdomain/zero/1.0' in s:return 'CC0-candidate'
 return 'unknown-review'
def inventory(root):
 files=[]; notices=[]; guid={}; count=0; total=0
 for d,dirs,names in os.walk(root,followlinks=False):
  dirs[:]=sorted(x for x in dirs if x.lower() not in IGNORE and not x.startswith('.') and not (Path(d)/x).is_symlink())
  for f in sorted(names):
   p=Path(d)/f
   if p.is_symlink() or not p.is_file():continue
   n=p.relative_to(root).as_posix();count+=1
   if count>MAX_FILES:raise ValueError('file count limit; narrow source root')
   if f.startswith('.') or f.lower().endswith(('.pem','.key','.pfx')):continue
   if p.stat().st_size>MAX_FILE:continue
   kind=EXT.get(p.suffix.lower())
   notice=f.lower().startswith(('license','licence','copying','notice','copyright','third-party','third_party'))
   if not (kind or notice or f.endswith('.meta')):continue
   b=p.read_bytes();total+=len(b)
   if total>256*1024*1024:raise ValueError('inventory byte limit; narrow source root')
   if notice:notices.append({'path':n,'sha256':sha(b),'signal':signals(b)})
   if f.endswith('.meta'):
    m=re.search(rb'(?m)^guid:\s*([a-f0-9]{32})\s*$',b)
    if m:
     g=m.group(1).decode()
     if g in guid:guid[g]=None
     else:guid[g]=n[:-5]
   if kind:
    text=b.decode('utf-8',errors='replace') if kind in ('shader','logic','material','scene','animation') else ''
    refs=sorted(set(re.findall(r'res://[^"\s<>]+',text)))
    ids=sorted(set(re.findall(r'guid:\s*([a-f0-9]{32})',text)))
    files.append({'path':n,'kind':kind,'sha256':sha(b),'bytes':len(b),'routes':ROUTES[kind],
                  'godot_refs':refs,'unity_guids':ids,'status':'review-required'})
 for f in files:
  f['dependency_paths']=sorted(set(x[6:] for x in f['godot_refs'] if (root/x[6:]).is_file())|
                               {guid[x] for x in f['unity_guids'] if guid.get(x)})
  f['unresolved_refs']=[x for x in f['godot_refs'] if not (root/x[6:]).is_file()]+[x for x in f['unity_guids'] if not guid.get(x)]
 godot=(root/'project.godot').is_file() or any(x['path'].endswith(('.gd','.gdshader','.tscn')) for x in files)
 unity=(root/'ProjectSettings/ProjectVersion.txt').is_file() or (root/'Assets').is_dir()
 return {'schema':'meta-engine-inventory-v1','engine':'mixed' if godot and unity else 'godot' if godot else 'unity' if unity else 'unknown','files':files,'license_notices':notices}
def stage(root,review,out):
 if out.exists():raise ValueError('new staging directory required')
 if review.get('schema')!='meta-engine-review-v1' or not re.fullmatch(r'[a-f0-9]{40,64}',review.get('revision','')) or not review.get('source') or not review.get('reviewer'):raise ValueError('review must pin source, revision, reviewer')
 inv=inventory(root);idx={x['path']:x for x in inv['files']}
 if not review.get('entries'):raise ValueError('empty review')
 selected={};notices={}
 for e in review['entries']:
  n=e['path'];f=idx.get(n)
  if n in selected or not f or f['sha256']!=e.get('sha256'):raise ValueError('missing, duplicate or changed source: '+n)
  if e.get('license') not in ALLOWED or not e.get('basis'):raise ValueError('rights not cleared: '+n)
  l=e['notice_path'];lb=read(root,l)
  if l==n or sha(lb)!=e.get('notice_sha256'):raise ValueError('license notice changed')
  signal=signals(lb)
  if not any(x['path']==l for x in inv['license_notices']):raise ValueError('notice not inventoried')
  if e['license']=='MIT' and signal!='MIT-candidate':raise ValueError('MIT notice mismatch')
  if signal in ('Unity-Companion-restricted','copyleft-review') and e['license']!='LicenseRef-OwnerAuthorized':raise ValueError('restricted notice')
  selected[n]={'path':n,'sha256':f['sha256'],'license':e['license'],'basis':e['basis'],'notice_path':l,'kind':f['kind'],'routes':f['routes'],'dependency_paths':f['dependency_paths'],'unresolved_refs':f['unresolved_refs']}
  notices[l]=lb
 for n,e in selected.items():
  missing=[p for p in e['dependency_paths'] if p not in selected]
  if missing or e['unresolved_refs']:raise ValueError('missing reviewed dependencies: '+n+' '+str(missing+e['unresolved_refs']))
 # Pre-read and hash again: reviewed bytes, not changed checkout bytes.
 payload={n:read(root,n) for n in selected}
 if any(sha(b)!=selected[n]['sha256'] for n,b in payload.items()):raise ValueError('source changed')
 out.mkdir(parents=True)
 for folder,items in [('source',payload),('notices',notices)]:
  for n,b in items.items():
   p=out/folder/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
 (out/'engine-import.json').write_text(json.dumps({'schema':'meta-engine-import-v1','status':'candidate','engine':inv['engine'],'source':review['source'],'revision':review['revision'],'reviewer':review['reviewer'],'entries':list(selected.values()),'execution':'review-required'},indent=2),encoding='utf-8')
def main():
 p=argparse.ArgumentParser();s=p.add_subparsers(dest='cmd',required=True)
 a=s.add_parser('scan');a.add_argument('root',type=Path);a.add_argument('--out',type=Path,required=True)
 a=s.add_parser('stage');a.add_argument('root',type=Path);a.add_argument('review',type=Path);a.add_argument('--out',type=Path,required=True)
 a=p.parse_args();root=a.root.resolve(strict=True)
 if not root.is_dir():raise ValueError('source directory required')
 if a.cmd=='scan':
  with a.out.open('x',encoding='utf-8') as f:json.dump(inventory(root),f,indent=2)
 else:stage(root,json.loads(a.review.read_text()),a.out)
if __name__=='__main__':main()
