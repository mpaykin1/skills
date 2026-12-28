from pathlib import Path as P
import subprocess
p=P(__file__).resolve().parent
s=(p/'axis-cpu-generated.mjs').read_text();s=s[:s.index(' // Compare source-selected physical paths before/after.')]+(p/'axis-bed-audit.part').read_text();(p/'axis-rig-bed-generated.mjs').write_text(s);subprocess.run(['node',str(p/'axis-rig-bed-generated.mjs')],check=True)
