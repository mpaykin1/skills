#!/usr/bin/env python3
"""Build a one-file offline original demo with a separately authorized Three.js vendor."""
from pathlib import Path
import argparse, hashlib
p=argparse.ArgumentParser()
p.add_argument('--vendor',type=Path,required=True);p.add_argument('--license',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args();vendor=a.vendor.read_text();lic=a.license.read_text()
if 'Three.js' not in vendor[:2500] or 'Permission is hereby granted' not in lic: raise SystemExit('Expected Three.js vendor and full MIT notice')
if '</script' in vendor.lower(): raise SystemExit('Unexpected inline script termination')
root=Path(__file__).resolve().parents[1]
body='\n'.join((root/'runtime'/f).read_text() for f in ['engrave.js','organic-tree.js','eroded-stone.js','abbey-masonry.js','building-forge.js','architecture-expansion.js','demo.js'])
if '</script' in body.lower():raise SystemExit('Unexpected generated inline script termination')
s='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>Ветровая обсерватория — Живая гравюра</title><style>html,body{margin:0;background:#c7a88c;width:100%;height:100%;overflow:hidden;touch-action:none}canvas{display:block;width:100vw;height:100vh}</style><!-- Three.js license:\n'+lic.replace('--','—')+'\n--><body><script>'+vendor+'\n</script><script>'+body+'\n</script></body></html>'
a.out.write_text(s,encoding='utf-8')
print(len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
