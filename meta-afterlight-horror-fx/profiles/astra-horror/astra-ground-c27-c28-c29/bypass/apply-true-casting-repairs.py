"""Replace only eight post-machined surfaces with watertight no-crossing castings. The chosen exact f32 records substitute for (not duplicate) their old quantized payload."""
from pathlib import Path as P
import json,struct,hashlib,re,sys,gzip,base64
p=P(__file__).resolve().parent;t=p.parent/'a02-astra-ground-shell-repair';a=t/'axis-hardware'
if a.is_symlink():a.unlink()
a.mkdir(exist_ok=True);sys.path.insert(0,str(p/'axis-hardware'));from fixture_codec import encode,decode
rawsrc=(p/'axis-hardware/rail-fittings-stock.mjs').read_text();zip0=base64.b64decode(re.search("CUT_STOCK='([^']+)'",rawsrc)[1]);raw0=decode(zip0);solutions=json.loads(gzip.decompress((t/'metal-test/machined-good.gz').read_bytes()));ids={int(q['name'].split()[-1]):q for q in solutions};assert len(ids)==8
b=bytearray();o=0;extra=bytearray([len(ids)])
for i in range(428):
 n,ni=struct.unpack_from('<HH',raw0,o);end=o+28+6*n+(1 if n<256 else 2)*ni
 b.extend(raw0[o:end] if i not in ids else b'\0\0\0\0'+raw0[o+4:o+28]);o=end
 if i in ids:
  q=ids[i];v=q['p'];ix=q['ix'];assert max(ix)<256 and len(v)<256;extra.extend(struct.pack('<HHH',i,len(v),len(ix)));extra.extend(b''.join(struct.pack('<3f',*v0) for v0 in v));extra.extend(bytes(ix))
assert o==len(raw0);changed=encode(b);assert decode(changed)==b
s=rawsrc.replace(base64.b64encode(zip0).decode(),base64.b64encode(changed).decode());(a/'rail-fittings-stock.mjs').write_text(s)
def fresh(name,txt):
 f=t/name
 if f.is_symlink():f.unlink()
 f.write_text(txt)
fresh('casting-shell-repair.mjs',"const bytes='"+base64.b64encode(extra).decode()+"';\n"+"""export function repairedShells(){const a=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),d=new DataView(a.buffer),r={};let j=1;const u=()=>{const x=d.getUint16(j,true);j+=2;return x},f=()=>{const x=d.getFloat32(j,true);j+=4;return x};for(let k=0;k<a[0];k++){const id=u(),n=u(),ct=u(),p=Array.from({length:n},()=>[f(),f(),f()]),ix=a.subarray(j,j+ct);j+=ct;r[id]={p,ix};}if(j!==a.length)throw Error('recast part truncated');return r;}\n""")
s=(p/'axis-replay.mjs').read_text();s="import {repairedShells} from './casting-shell-repair.mjs';\n"+s.replace('const orig=track.children','const repaired=repairedShells(),orig=track.children').replace('n=u16(),ni=u16(),lo=',"n0=u16(),ni0=u16(),rec=repaired[j],n=rec?rec.p.length:n0,ni=rec?rec.ix.length:ni0,lo=").replace('let xyz=lo.map','let xyz=rec?rec.p[i]:lo.map').replace('start+(n<256?um[ptr++]:u16())','start+(rec?rec.ix[i]:n<256?um[ptr++]:u16())');fresh('axis-replay.mjs',s)
# Resolve imports locally so fixtures decode the new packet, rather than those at a symlink's target.
for n in ['axis-fixture-unpack.mjs','axis-bearing-planes.mjs','axis-architecture-runtime.mjs','axis-sleeper-runtime.mjs','axis-paving-replay.mjs','axis-castings.mjs']:fresh(n,(p/n).read_text())
print('old/new zlib cut payload',len(zip0),len(changed),'replacement f32/index supplement',len(extra),sorted(ids))
