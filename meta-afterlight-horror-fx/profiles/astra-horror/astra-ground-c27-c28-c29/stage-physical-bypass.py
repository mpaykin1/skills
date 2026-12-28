"""Make an isolated sibling worktree for the tram-clear local grade; no existing reserves or original donor files are overwritten."""
from pathlib import Path as P
import os,shutil,json
p=P(__file__).resolve().parent;t=p.parent/'a02-astra-ground-bypass';t.mkdir(exist_ok=True);(t/'axis-hardware').mkdir(exist_ok=True)
for f in p.iterdir():
 if f.is_symlink():
  o=t/f.name
  if not o.exists() and not o.is_symlink():o.symlink_to(os.readlink(f))
 elif f.is_file() and (f.suffix in {'.part','.py','.cjs','.mjs'} or f.name in {'rail-axis-study.json','reference-rail-trace.json','axis-actual-receipt.json'}):
  if 'generated' in f.name or f.name.startswith(('axis-r16','axis-ground-runtime','axis-architecture-runtime','axis-ground-source','axis-bundle','supported-entry','milled-entry','axis-entry','entry.mjs','axis-bed-stock','axis-cast-recipe')):continue
  if f.name=='rail-fittings-stock.mjs':
   if not (t/f.name).exists():(t/f.name).symlink_to(f)
  else:shutil.copy2(f,t/f.name)
for fname in ['repair-cut-surface.py','stitch-fittings.py','audit-solid-fittings.py']:
 shutil.copy2(p/'axis-hardware'/fname,t/'axis-hardware'/fname)
s=(p/'build-axis-study.py').read_text()
s=s.replace("(p/'reference-route.mjs').write_text(axis)","""axis=axis.replace('+delta;}', '+delta-lateral; }').replace('return '+base,'const t=Math.max(0,1-Math.abs((z+10.45)/6)),lateral=.52*t*t*t*(10+t*(-15+6*t));return '+base);(p/'reference-route.mjs').write_text(axis)""")
(t/'build-axis-study.py').write_text(s)
