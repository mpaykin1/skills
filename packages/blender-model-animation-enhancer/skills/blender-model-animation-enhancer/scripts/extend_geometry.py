#!/usr/bin/env python3
"""Interleave new CPU rasterized views without changing original GLBs or old views."""
import base64,gzip,hashlib,json,sys,zipfile
from pathlib import Path
base,odd,source,out=map(Path,sys.argv[1:5]);s=base.read_text();dec=json.JSONDecoder()
def read(name):
 start=s.index('const '+name+'=')+len('const '+name+'=');value,length=dec.raw_decode(s[start:]);return start,start+length,value
_,_,pack=read('PACK');a,b,old=read('ORBIT');new=json.loads(odd.read_text())
with zipfile.ZipFile(source) as z:
 assert len(pack)==16 and all(gzip.decompress(base64.b64decode(x))==z.read(f'walk/{i:02d}_full.glb') for i,x in enumerate(pack))
assert len(old['pages'])==len(new['pages'])==8 and all(old[k]==new[k] for k in ['w','h','origin','fps','n'])
old['pages']=[p for pair in zip(old['pages'],new['pages']) for p in pair];old['views']=16
s=s[:a]+json.dumps(old,separators=(',',':'))+s[b:]
anchor='const view=((Math.round(-yaw(t)/(Math.PI/4))%8)+8)%8'
assert s.count(anchor)==1
s=s.replace(anchor,'const count=ORBIT.pages.length,view=((Math.round(-yaw(t)/(2*Math.PI/count))%count)+count)%count')
# Context loss during asynchronous GLB decoding must not start a second renderer.
anchor='let raf=0;const orbitImgs='
assert s.count(anchor)==1;s=s.replace(anchor,'let raf=0,fallbackActive=false;const orbitImgs=')
anchor='function fallback(){cancelAnimationFrame(raf);'
assert s.count(anchor)==1;s=s.replace(anchor,'function fallback(){if(fallbackActive)return;fallbackActive=true;cancelAnimationFrame(raf);')
anchor='for(const s of PACK)frames.push(await decode(s));state.frames=frames.length;'
assert s.count(anchor)==1;s=s.replace(anchor,'for(const s of PACK){if(fallbackActive)return;frames.push(await decode(s));}if(fallbackActive)return;state.frames=frames.length;')
assert not out.exists();out.write_text(s,encoding='utf-8');print(len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
