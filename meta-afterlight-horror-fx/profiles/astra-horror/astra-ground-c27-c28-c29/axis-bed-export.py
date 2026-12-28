from pathlib import Path as P
import subprocess
p=P(__file__).resolve().parent
s=(p/'axis-cpu-generated.mjs').read_text()
s=s[:s.index(' // Compare source-selected physical paths before/after.')]+(p/'axis-bed-export.part').read_text()
(p/'axis-bed-export.generated.mjs').write_text(s);subprocess.run(['node',str(p/'axis-bed-export.generated.mjs')],cwd=p,check=True)
