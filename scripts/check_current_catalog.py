#!/usr/bin/env python3
import argparse, json, pathlib, sys

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=pathlib.Path,default=pathlib.Path(__file__).resolve().parents[1])
    ap.add_argument('--live-inventory',type=pathlib.Path)
    a=ap.parse_args(); root=a.root.resolve(); errors=[]
    index=json.loads((root/'catalog-current.json').read_text(encoding='utf-8'))
    catalog=json.loads((root/'catalog.json').read_text(encoding='utf-8'))
    rows=index['packages']; byname={r['name']:r for r in rows}
    if len(byname)!=len(rows): errors.append('duplicate current package')
    for r in rows:
        name=r['name']; expected=root/'releases'/name/r['version']; path=root/r['path']
        if path.resolve()!=expected.resolve() or not path.is_dir(): errors.append(name+': missing version directory'); continue
        receipt=path/'SYNC.json'
        if not receipt.is_file(): errors.append(name+': missing SYNC.json')
        else:
            s=json.loads(receipt.read_text(encoding='utf-8'))
            if (s['name'],s['version'],s['files'])!=(name,r['version'],r['files']): errors.append(name+': receipt mismatch')
        files=[p for p in path.rglob('*') if p.is_file() and p!=receipt]
        if len(files)!=r['files']: errors.append(name+': file count mismatch')
        if not r['skills'] or any(not (path/f).is_file() for f in r['skills']+r.get('demos',[])): errors.append(name+': missing skill/demo')
        if r['files']+len(r.get('excluded',[]))!=r['source_files']: errors.append(name+': exclusion accounting mismatch')
        entries=[x for x in catalog['packages'] if x['name']==name]
        if len(entries)!=1 or entries[0]['version']!=r['version'] or not (root/entries[0]['skill']).is_file(): errors.append(name+': catalog mismatch')
    if a.live_inventory:
        live=json.loads(a.live_inventory.read_text(encoding='utf-8')); live=live.get('plugins',[]) if isinstance(live,dict) else live
        actual={x['name']:x['version'] for x in live if not x['name'].startswith('dev-')}
        if actual!={n:r['version'] for n,r in byname.items()}: errors.append('live inventory drift')
    print(json.dumps({'packages':len(rows),'missing_demo_snapshots':sum(not r.get('demos') for r in rows),'excluded_files':sum(len(r.get('excluded',[])) for r in rows),'errors':errors},ensure_ascii=False))
    return bool(errors)
if __name__=='__main__': sys.exit(main())
