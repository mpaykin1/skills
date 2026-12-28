from pathlib import Path as P
import subprocess
p=P(__file__).resolve().parent;s=(p/'supported-cpu-generated.mjs').read_text()
s=s[:s.index(' // Compare source-selected physical paths before/after.')]+(p/'ground-preserved-props.part').read_text();(p/'prop-test.generated.mjs').write_text(s);subprocess.run(['node',str(p/'prop-test.generated.mjs')],cwd=p,check=True)
