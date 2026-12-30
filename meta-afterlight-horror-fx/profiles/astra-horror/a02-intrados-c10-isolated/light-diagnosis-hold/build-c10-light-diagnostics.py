"""Reproduce the three read-only physical light diagnostics from the exact #416 current source fixture.
Do not run Chromium or install any new source. Existing parent build-current-cpu.py is the pinned source fixture."""
from pathlib import Path as P
import subprocess,sys
p=P(__file__).resolve().parent;base=p/'test-current-combined.mjs'
if not base.exists():subprocess.run([sys.executable,str(p/'build-current-cpu.py')],cwd=p,check=True)
s=base.read_text();start="const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))";assert s.count(start)==1
prefix=s[:s.index(start)]+(p/'audit-intrados-light-tail.part').read_text()
files={'test-intrados-light.mjs':prefix}
start2='const rows=[];\nfor(const q of ctrl.chosen)';assert prefix.count(start2)==1
for out,tail in [('test-c10-rough-bounce.mjs','integrate-c10-reflected-light-tail.part'),('test-c10-lamp-path.mjs','diagnose-c10-lamp-tail.part')]:
 files[out]=prefix[:prefix.index(start2)]+(p/tail).read_text()
for name,text in files.items():
 (p/name).write_text(text)
 subprocess.run(['node','--check',str(p/name)],cwd=p,check=True)
print('Generated three exact source-only diagnostic entry points. Run each with node in this directory.')
