"""Remove entire caller-authorized fracture assemblies, preserving every other JSON record exactly."""
import argparse,json
from pathlib import Path
a=argparse.ArgumentParser();a.add_argument('--input',required=True);a.add_argument('--keys',required=True,help='JSON array of [sourceSignId, side] assembly keys');a.add_argument('--out',required=True);q=a.parse_args()
pieces=json.loads(Path(q.input).read_text());keys=json.loads(q.keys)
if not isinstance(keys,list) or not keys or any(not isinstance(k,list) or len(k)!=2 or not isinstance(k[0],int) or k[1] not in [-1,1] for k in keys):raise ValueError('invalid assembly keys')
requested={tuple(k) for k in keys}
if len(requested)!=len(keys):raise ValueError('duplicate assembly key')
available={(p['id'],p['side'])for p in pieces}
if not requested<=available:raise ValueError('unknown assembly key')
remaining=[p for p in pieces if (p['id'],p['side']) not in requested]
if not remaining:raise ValueError('empty remainder')
Path(q.out).write_text(json.dumps(remaining,separators=(',',':')))
