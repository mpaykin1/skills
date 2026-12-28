"""Repair actual fracture-cap boundary triangulation and compare identical seeds; sealed input never overwritten."""
from pathlib import Path as P
import re,subprocess,sys
p=P(__file__).resolve().parent;t=p.parent/'a02-astra-ground-shell-repair';t.mkdir(exist_ok=True)
for f in p.iterdir():
 if f.name.startswith(('native','bank-self','bank-rail','ground-runtime')):continue
 z=t/f.name
 if (f.is_file() or f.is_symlink() or f.name=='axis-hardware') and not z.exists() and not z.is_symlink():z.symlink_to(f.resolve())
f=t/'axis-ground-runtime.mjs'
if f.is_symlink():f.unlink()
s=(p/'axis-ground-runtime.mjs').read_text()
old="const topTriangles=T.ShapeUtils.triangulateShape(src.map(v=>new T.Vector2(...v)),[]);for(const tri of topTriangles){let [a,b,c]=tri;if(cross(src[a],src[b],src[c])<0)[b,c]=[c,b];ix.push(a,b,c,4*n+a,4*n+c,4*n+b);}"
new="""const topRing=Array.from({length:n},(_,i)=>[ps[(4*n+i)*3],ps[(4*n+i)*3+2]]);
 for(const [ring,y,up]of [[src,0,false],[topRing,4*n,true]]){const tris=T.ShapeUtils.triangulateShape(ring.map(v=>new T.Vector2(...v)),[]);for(let [a,b,c]of tris){if(cross(ring[a],ring[b],ring[c])<0)[b,c]=[c,b];if(up)ix.push(y+a,y+c,y+b);else ix.push(a,b,c);}}"""
assert s.count(old)==1;f.write_text(s.replace(old,new))
e=t/'supported-cpu-generated.mjs'
if e.is_symlink():e.unlink()
e.write_bytes((p/'supported-cpu-generated.mjs').read_bytes())
for n in ('bank-self-bvh.py','audit-bank-self.py','classify-self-pairs.py'):
 z=t/n
 if z.is_symlink():z.unlink()
 z.write_bytes((p/n).read_bytes())
subprocess.run([sys.executable,str(t/'audit-bank-self.py')],cwd=t,check=True)
subprocess.run([sys.executable,str(t/'classify-self-pairs.py')],cwd=t,check=True)
