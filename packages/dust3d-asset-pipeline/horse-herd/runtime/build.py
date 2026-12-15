"""Bundle the reusable ES-module API into a single offline scene. No CDN."""
from pathlib import Path
import argparse,re
p=argparse.ArgumentParser();p.add_argument('template',type=Path);p.add_argument('module',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
source=a.template.read_text(encoding='utf-8');module=a.module.read_text(encoding='utf-8');marker='/*__DUST3D_LIVING_WORLD__*/'
assert source.count(marker)==1 and not a.out.exists()
# This module intentionally has no external imports: exports become local declarations.
assert not re.search(r'^\s*import\s',module,re.M)
module=re.sub(r'^export (?=(?:function|const|let|class)\b)','',module,flags=re.M)
assert not re.search(r'^\s*export\s',module,re.M)
a.out.write_text(source.replace(marker,module),encoding='utf-8')