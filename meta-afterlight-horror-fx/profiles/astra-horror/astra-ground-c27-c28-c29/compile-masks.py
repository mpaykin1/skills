"""Archive accepted proposal indices only, not geometry/texture. Runtime recalculates each height and obstacle pair."""
import json,base64
from pathlib import Path
a=json.loads(Path('cpu-proof.json').read_text());bits=bytearray((a['attempts']+7)//8)
for r in a['records']:
 i=(r['seed']-11007)//449-1;bits[i//8]|=1<<(i%8)
Path('ground-placement-mask.mjs').write_text("export const PRECHECKED='"+base64.b64encode(bits).decode()+"';\nexport const EXPECTED_COUNT="+str(len(a['records']))+";\n")
