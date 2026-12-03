#!/usr/bin/env python3
"""Verify an immutable META ASSETS pack without extracting or executing content."""
import hashlib,json,re,sys,zipfile
from pathlib import PurePosixPath
MAX_TOTAL=2*1024**3
MAX_FILE=512*1024**2
HEX=re.compile(r'^[0-9a-f]{64}$')
def require(c,m):
    if not c: raise ValueError(m)
def verify(path):
    with zipfile.ZipFile(path) as z:
        infos=z.infolist(); names=[i.filename for i in infos]
        require(len(infos)<=10000 and len(names)==len(set(names)), 'too many or duplicate entries')
        require(sum(i.file_size for i in infos)<=MAX_TOTAL and all(i.file_size<=MAX_FILE for i in infos),'size limit')
        require('manifest.json' in names and z.getinfo('manifest.json').file_size<=8*1024**2,'missing/large manifest')
        m=json.loads(z.read('manifest.json')); require(m.get('schema')=='meta-asset-pack-v1','schema')
        for k in ('asset_id','revision','producer','rights'): require(isinstance(m.get(k),str) and bool(m[k].strip()),k)
        require(m.get('approval') in ('candidate','approved','rejected'),'approval')
        require(m.get('visibility') in ('private','public'),'visibility')
        entries=m.get('entries'); require(isinstance(entries,list) and 0<len(entries)<=10000,'entries')
        seen=set(); folded=set(); verified=set()
        for e in entries:
            h=e.get('sha256'); p=e.get('path'); n=e.get('name')
            require(isinstance(h,str) and HEX.fullmatch(h) and p==f'objects/{h[:2]}/{h}','object path/hash')
            require(isinstance(n,str) and n and len(n)<=1024 and '\\' not in n and ':' not in n and not any(ord(c)<32 for c in n),'logical path')
            logical=PurePosixPath(n)
            require(not logical.is_absolute() and '..' not in logical.parts and n==logical.as_posix() and n!='.' and n not in seen,'logical path')
            require(n.casefold() not in folded,'duplicate logical path')
            seen.add(n); folded.add(n.casefold()); info=z.getinfo(p)
            require(type(e.get('bytes')) is int and e['bytes']==info.file_size,'size mismatch')
            if p not in verified:
                d=hashlib.sha256()
                with z.open(info) as f:
                    for b in iter(lambda:f.read(1024*1024),b''):d.update(b)
                require(d.hexdigest()==h,'hash mismatch'); verified.add(p)
        for n in seen:
            require(not any(p.as_posix() in seen for p in PurePosixPath(n).parents if p.as_posix()!='.'),'file/directory conflict')
        require(set(names)==verified|{'manifest.json'},'unregistered payload')
        return {'asset_id':m['asset_id'],'revision':m['revision'],'records':len(entries),'objects':len(verified),'integrity':'verified','approval':m['approval']}
if __name__=='__main__':
    try: print(json.dumps(verify(sys.argv[1]),ensure_ascii=False))
    except Exception as e: print(f'BLOCKED: {e}',file=sys.stderr);sys.exit(1)
