#!/usr/bin/env python3
"""Close actual source pillar, keep side attributes and authored world placement."""
import hashlib,json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text();prefix=hashlib.sha256(src.encode()).hexdigest()
assert prefix=='640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a'
old=src[src.index('function pillar(){'):src.index('const ruinMesh=')]
assert old.count('tri(a,')==2 and old.count('*.35')==4 and old.count('2.5')==3
# Canonical source boundary ring uses i=0..5, exactly first occurrence of source seam.
# Side face colors, authored tilted normals, original diagonal, and all positions retained.
new="""function pillar(){const a=[],low=[],high=[];for(let i=0;i<6;i++){const p=i*TAU/6,x=Math.cos(p)*.35,z=Math.sin(p)*.35;low.push([x,0,z]);high.push([x,2.5,z])}for(let i=0;i<6;i++){const j=(i+1)%6,p=i*TAU/6,q=(i+1)*TAU/6,c=i%2?[.18,.35,.37]:[.10,.23,.3],n=[Math.cos((p+q)/2),.2,Math.sin((p+q)/2)];tri(a,low[i],high[i],low[j],n,c);tri(a,high[i],high[j],low[j],n,c);}
// Preserve each rim panel's material; cap fans weld both source loops and orient outwards.
for(let i=0;i<6;i++){const j=(i+1)%6,c=i%2?[.18,.35,.37]:[.10,.23,.3];tri(a,[0,0,0],low[i],low[j],[0,-1,0],c);tri(a,[0,2.5,0],high[j],high[i],[0,1,0],c)}return makeBuffer(a)}"""
assert src.count(old)==1
dst=src.replace(old,new);assert dst.replace(new,old)==src
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True);(out/'Veil9-Closure.html').write_text(dst)
sha=hashlib.sha256(dst.encode()).hexdigest()
(out/'build.json').write_text(json.dumps(dict(sourceSHA256=prefix,candidateSHA256=sha,sourceReversalExact=True,bytes=len(dst.encode()),deltaBytes=len(dst.encode())-len(src.encode()),onlyFunction='pillar',newCapFanCount=12,ownerArtPending=True),indent=2)+'\n')
print(sha,len(dst.encode()))
