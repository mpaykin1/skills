"""CPU source diagnostic: exact authorized GLB supplied by owner. No network."""
import sys,json,struct,hashlib
from pathlib import Path
if len(sys.argv)!=3:raise SystemExit('usage: prepare-authorized-input.py SOURCE.glb OUT.glb')
p=Path(sys.argv[1]);b=p.read_bytes();expected='cc249eaac8bd364bfb22fc341fe8c15e6ae78b498a851e2ca15429c4d87a0a13'
assert hashlib.sha256(b).hexdigest()==expected and len(b)==4008484,'wrong authorized source'
magic,ver,size,n,tag=struct.unpack_from('<5I',b);assert size==len(b) and tag==0x4e4f534a
src=json.loads(b[20:20+n]);old=json.dumps({k:src.get(k) for k in ('animations','skins','nodes','accessors')},sort_keys=True);rest=b[20+n:]
for k in ['materials','textures','images','samplers']:src.pop(k,None)
for m in src.get('meshes',[]):
 for prim in m['primitives']:prim.pop('material',None)
src.pop('extensionsUsed',None);src.pop('extensionsRequired',None)
assert old==json.dumps({k:src.get(k) for k in ('animations','skins','nodes','accessors')},sort_keys=True)
s=json.dumps(src,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
out=struct.pack('<5I',magic,ver,20+len(s)+len(rest),len(s),tag)+s+rest
assert hashlib.sha256(out).hexdigest()=='bfccaf5248c037f0a0818f0996adaf80044cf3fa0fd5feda33ec5d16ac6e8f13'
Path(sys.argv[2]).write_bytes(out)
