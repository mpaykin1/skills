#!/usr/bin/env python3
"""Lossless, content-addressed capture of local HTML. No network or execution."""
import argparse, base64, hashlib, json, pathlib, re, subprocess, shutil, tempfile, zipfile
from collections import Counter
DATA = re.compile(rb'data:([a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})')
SCRIPT = re.compile(rb'<script\b([^>]*)>(.*?)</script\s*>', re.I|re.S)
STYLE = re.compile(rb'<style\b([^>]*)>(.*?)</style\s*>', re.I|re.S)
SVG = re.compile(rb'<svg\b[^>]*>.*?</svg\s*>', re.I|re.S)
EXT={'image/webp':'webp','image/png':'png','image/jpeg':'jpg','image/svg+xml':'svg','audio/ogg':'ogg','font/woff2':'woff2','application/javascript':'js','text/css':'css','application/json':'json','text/plain':'txt','text/html':'html'}
def digest(b): return hashlib.sha256(b).hexdigest()
def collect(paths, output):
    objects={}; projects=[]
    with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        def store(b,mime,kind):
            h=digest(b)
            if h not in objects:
                dest=f'objects/{h}.{EXT.get(mime,"bin")}'
                z.writestr(dest,b);objects[h]={'path':dest,'size':len(b),'mime':mime,'kind':kind}
            return h
        for path in paths:
            raw=path.read_bytes(); root=store(raw,'text/html','original'); refs=[]; blocks=[]
            for m in DATA.finditer(raw):
                mime=m[1].decode(); encoded=m[2]; value=base64.b64decode(encoded,validate=True)
                assert base64.b64encode(value)==encoded, 'noncanonical base64'
                h=store(value,mime,'embedded-asset');refs.append({'sha256':h,'offset':m.start(),'length':m.end()-m.start()})
            for m in SVG.finditer(raw):
                refs.append({'sha256':store(m[0],'image/svg+xml','inline-svg'),'offset':m.start(),'length':len(m[0])})
            for regex,kind in [(SCRIPT,'script'),(STYLE,'style')]:
                for m in regex.finditer(raw):
                    attrs=m[1].decode('utf8','replace'); b=m[2]; syntax='not_applicable'; mime='text/css' if kind=='style' else 'application/javascript'
                    t=re.search(r'\btype\s*=\s*["\']([^"\']+)',attrs,re.I); typ=t[1].lower() if t else ''
                    if kind=='script' and typ in ('application/json','text/plain'):mime=typ
                    elif kind=='script' and typ in ('','module','text/javascript','application/javascript'):
                        syntax='not_checked'
                        if shutil.which('node'):
                            with tempfile.TemporaryDirectory() as td:
                                p=pathlib.Path(td)/('script.mjs' if typ=='module' else 'script.js');p.write_bytes(b)
                                r=subprocess.run(['node','--check',str(p)],capture_output=True,timeout=30);syntax='pass' if r.returncode==0 else 'fail'
                    elif kind=='script':mime='text/plain'
                    h=store(b,mime,'source-block');blocks.append({'sha256':h,'kind':kind,'attrs':attrs,'offset':m.start(2),'length':len(b),'syntax':syntax,'runtime':'unverified'})
            projects.append({'filename':path.name,'sha256':root,'assets':refs,'source_blocks':blocks,'visibility':'private','runtime':'unverified','reuse':'review license, dependencies and runtime before promotion'})
        manifest={'schema':1,'objects':objects,'html_sources':projects,'scope':'embedded base64 assets, inline SVG, script/style blocks and exact originals; other dynamically encoded content remains in originals','verification':'content SHA-256 and source byte ranges; node syntax where supported, not gameplay validation'}
        z.writestr('manifest.json',json.dumps(manifest,ensure_ascii=False,indent=2))
    with zipfile.ZipFile(output) as z:
        for h,o in objects.items(): assert digest(z.read(o['path']))==h
        for p in projects:
            raw=z.read(objects[p['sha256']]['path'])
            for a in p['assets']:
                sub=raw[a['offset']:a['offset']+a['length']]; value=base64.b64decode(sub.split(b',',1)[1],validate=True) if sub.startswith(b'data:') else sub
                assert digest(value)==a['sha256']
            for a in p['source_blocks']: assert digest(raw[a['offset']:a['offset']+a['length']])==a['sha256']
    print(json.dumps({'html':len(projects),'unique_assets':sum(o['kind'] in ('embedded-asset','inline-svg') for o in objects.values()),'unique_source_blocks':sum(o['kind']=='source-block' for o in objects.values()),'syntax':dict(Counter(b['syntax'] for p in projects for b in p['source_blocks'])),'output':str(output)},ensure_ascii=False))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('output',type=pathlib.Path);a.add_argument('html',type=pathlib.Path,nargs='+');args=a.parse_args();collect(args.html,args.output)
