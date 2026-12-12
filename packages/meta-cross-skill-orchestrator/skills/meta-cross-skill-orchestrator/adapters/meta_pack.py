#!/usr/bin/env python3
"""META ASSETS v1 extension: immutable code/assets, no code execution.
Build or verify and extract to a fresh directory. Dependency resolution is explicit.
"""
import argparse, hashlib, json, os, re, stat, tempfile, zipfile, shutil
from pathlib import Path, PurePosixPath
MAX_FILE=512*1024**2
MAX_TOTAL=2*1024**3
HEX=re.compile(r'^[a-f0-9]{64}$')
ID=re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$')
CODE={'.py','.js','.mjs','.cjs','.ts','.glsl','.vert','.frag','.wasm','.css'}

def need(x,m):
    if not x: raise ValueError(m)
def sha(b): return hashlib.sha256(b).hexdigest()
def logical(n):
    need(isinstance(n,str) and n and len(n)<=1024 and '\\' not in n and ':' not in n and not any(ord(c)<32 for c in n),'unsafe logical path')
    p=PurePosixPath(n);need(not p.is_absolute() and '..' not in p.parts and n==p.as_posix() and n!='.','unsafe logical path');return p

def check_manifest(m):
    need(m.get('schema')=='meta-asset-pack-v1','schema')
    for k in ('asset_id','revision','producer','rights'):need(isinstance(m.get(k),str) and m[k].strip(),k)
    need(m.get('visibility') in ('private','public') and m.get('approval') in ('candidate','approved','rejected'),'visibility/approval')
    if m.get('contract_extension')=='meta-code-assets-v1':
        for k in ('project_id','asset_id','revision','producer'):need(ID.fullmatch(m[k]),k)
        need(m.get('parent_manifest_sha256') is None or HEX.fullmatch(m['parent_manifest_sha256']),'parent hash')
        need(isinstance(m.get('dependencies'),list),'dependencies')
        for d in m['dependencies']:
            need(isinstance(d,dict) and isinstance(d.get('id'),str) and d['id'] and isinstance(d.get('version'),str) and d['version'] and d.get('status') in ('required','optional','unverified'),'dependency contract')
        need(m.get('execution_policy')=='explicit-reviewed-only','execution policy')
    es=m.get('entries');need(isinstance(es,list) and 0<len(es)<=10000,'entries')
    paths=set();fold=set();objects={}
    for e in es:
        n=logical(e['name']).as_posix();h=e['sha256'];p=e['path'];size=e['bytes']
        need(n not in paths and n.casefold() not in fold,'duplicate logical path');paths.add(n);fold.add(n.casefold())
        need(isinstance(h,str) and HEX.fullmatch(h) and p==f'objects/{h[:2]}/{h}' and type(size)==int and 0<=size<=MAX_FILE,'object contract')
        need(p not in objects or objects[p]==size,'conflicting object sizes');objects[p]=size
        if m.get('contract_extension')=='meta-code-assets-v1':
            need(isinstance(e.get('kind'),str) and e['kind'] and isinstance(e.get('source'),str) and e['source'] and isinstance(e.get('details'),dict),'entry metadata')
            if e['kind']=='code': need(e['details'].get('execution')=='review-required','code execution policy')
    for n in paths:
        need(not any(p.as_posix() in paths for p in logical(n).parents if p.as_posix()!='.'),'file/directory conflict')
    need(sum(objects.values())<=MAX_TOTAL,'total size')
    return objects

def verify(pack):
    with zipfile.ZipFile(pack) as z:
        infos=z.infolist();names=[i.filename for i in infos]
        need(len(names)==len(set(names)) and len(names)<=10001 and 'manifest.json' in names,'archive entries')
        need(all(not i.is_dir() and stat.S_IFMT(i.external_attr>>16) in (0,stat.S_IFREG) for i in infos),'unexpected file type')
        need(z.getinfo('manifest.json').file_size<=8*1024**2,'manifest too large')
        raw=z.read('manifest.json');m=json.loads(raw);obj=check_manifest(m)
        need(set(names)==set(obj)|{'manifest.json'},'unregistered payload')
        for p,size in obj.items():
            need(z.getinfo(p).file_size==size,'byte count mismatch');d=hashlib.sha256()
            with z.open(p) as f:
                for b in iter(lambda:f.read(1024*1024),b''):d.update(b)
            need(d.hexdigest()==p.rsplit('/',1)[-1],'SHA mismatch')
        return m,sha(raw)

def build(root,recipe,out):
    need(root.is_dir() and not root.is_symlink() and not out.exists() and out.parent.is_dir(),'new output and source directory required')
    m=json.loads(recipe.read_text());need(m.get('approval')=='candidate' and m.get('visibility')=='private','builder creates private candidates only')
    m.update(schema='meta-asset-pack-v1',contract_extension='meta-code-assets-v1',execution_policy='explicit-reviewed-only',entries=[])
    files={}
    for p in sorted(root.rglob('*')):
        need(not p.is_symlink(),'symlink not allowed')
        if p.is_dir():continue
        n=logical(p.relative_to(root).as_posix()).as_posix();need(p.is_file() and p.stat().st_size<=MAX_FILE,'invalid file')
        need(not any(x.lower() in ('.git','.env','node_modules','__pycache__') or x.lower().startswith('.env.') for x in p.relative_to(root).parts),'excluded file; create explicit staging directory')
        with p.open('rb') as f:h=hashlib.file_digest(f,'sha256').hexdigest()
        key=f'objects/{h[:2]}/{h}';files.setdefault(key,p)
        kind='code' if p.suffix.lower() in CODE else 'image' if p.suffix.lower() in ('.png','.jpg','.webp','.gif') else 'model' if p.suffix.lower() in ('.glb','.blend','.vox','.obj') else 'demo' if p.suffix.lower()=='.html' else 'documentation' if p.suffix.lower()=='.md' else 'data'
        m['entries'].append(dict(name=n,kind=kind,bytes=p.stat().st_size,sha256=h,path=key,source=m['producer']+'/'+n,details={'execution':'review-required'} if kind=='code' else {}))
    check_manifest(m)
    with tempfile.TemporaryDirectory(dir=out.parent) as d:
        temp=Path(d)/'pack.zip'
        with zipfile.ZipFile(temp,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            z.writestr('manifest.json',json.dumps(m,ensure_ascii=False,sort_keys=True,separators=(',',':')))
            for k,p in sorted(files.items()):z.write(p,k)
        verify(temp)
        # Publish the verified ZIP atomically, without replacing a competing output.
        # Unsupported hard links fail closed; never stream into the immutable path.
        os.link(temp,out)
    return verify(out)

def unpack(pack,out,manifest_sha,review_candidate=False):
    m,h=verify(pack);need(h==manifest_sha,'manifest pin mismatch');need(m['approval']=='approved' or (review_candidate and m['approval']=='candidate'),'asset not approved; review only with explicit flag')
    need(not out.exists() and out.parent.is_dir(),'new output required')
    with tempfile.TemporaryDirectory(dir=out.parent) as d:
        dest=Path(d)/'payload';dest.mkdir()
        with zipfile.ZipFile(pack) as z:
            for e in m['entries']:
                p=dest.joinpath(*logical(e['name']).parts);p.parent.mkdir(parents=True,exist_ok=True)
                with z.open(e['path']) as f,p.open('xb') as g:shutil.copyfileobj(f,g)
                with p.open('rb') as f:need(hashlib.file_digest(f,'sha256').hexdigest()==e['sha256'],'extracted hash mismatch')
        # Never overwrite an existing project or execute imported content.
        need(not out.exists(),'output collision');dest.rename(out)
    return m,h

def main():
    a=argparse.ArgumentParser();s=a.add_subparsers(dest='cmd',required=True)
    p=s.add_parser('build');p.add_argument('root',type=Path);p.add_argument('recipe',type=Path);p.add_argument('out',type=Path)
    p=s.add_parser('verify');p.add_argument('pack',type=Path)
    p=s.add_parser('unpack');p.add_argument('pack',type=Path);p.add_argument('out',type=Path);p.add_argument('--manifest-sha256',required=True);p.add_argument('--review-candidate',action='store_true')
    p=s.add_parser('find');p.add_argument('pack',type=Path);p.add_argument('query')
    x=a.parse_args()
    if x.cmd=='build':m,h=build(x.root,x.recipe,x.out)
    elif x.cmd=='unpack':m,h=unpack(x.pack,x.out,x.manifest_sha256,x.review_candidate)
    else:m,h=verify(x.pack)
    result={'asset_id':m['asset_id'],'revision':m['revision'],'manifest_sha256':h,'records':len(m['entries']),'objects':len({e['sha256'] for e in m['entries']}),'approval':m['approval'],'integrity':'verified'}
    if x.cmd=='find':result['matches']=[e for e in m['entries'] if x.query.casefold() in (e['name']+' '+e.get('kind','')).casefold()]
    print(json.dumps(result,ensure_ascii=False))
if __name__=='__main__':main()
