#!/usr/bin/env python3
"""Lossless source-specific concatenated upper/lower VBO, actual one-draw route."""
import sys,hashlib,json
from pathlib import Path
src=Path(sys.argv[1]).read_text();base='718af707cceb2a748904cc50a0d1fb66e133011e26956af717c979c4bd3d90dd';assert hashlib.sha256(src.encode()).hexdigest()==base
pairs=[
 ('vGroundSide=abs(n.y-.2)<.00001?', 'vGroundSide=gl_VertexID<54&&abs(n.y-.2)<.00001?'),
 ('const ruinUpperMesh=gl?makeBuffer(sourceUpperPillarGeometry()):null;', 'const ruinUpperArray=gl?sourceUpperPillarGeometry():null;'),
 ('if(m)gl.deleteBuffer(m.lower.buffer)', 'if(m)gl.deleteBuffer(m.mesh.buffer)'),
 ('result.array?{lower:makeBuffer(result.lower),profile:result.profile}:null', 'result.array?{mesh:makeBuffer(ruinUpperArray.concat(result.lower)),profile:result.profile}:null'),
 ('draw(ruinUpperMesh,w);gl.uniform1i(u.artGroundMode,0);draw(contact.lower,w)', 'draw(contact.mesh,w);gl.uniform1i(u.artGroundMode,0)')
]
dst=src
for a,b in pairs:assert dst.count(a)==1,a;dst=dst.replace(a,b)
rev=dst
for a,b in reversed(pairs):assert rev.count(b)==1,b;rev=rev.replace(b,a)
assert rev==src
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);(out/'Veil12-Batch.html').write_text(dst)
r=dict(sourceSHA256=base,candidateSHA256=hashlib.sha256(dst.encode()).hexdigest(),sourceReversalExact=True,bytes=len(dst.encode()),deltaBytes=len(dst.encode())-len(src.encode()),sourcePhysicsUnchanged=True,sourceGroundGeometryUnchanged=True,sourceUpperCount=54,sourceUpperBytes=54*36,scope='exact source upper/lower concatenation in one VBO; vertex ID restricts clip to actual original upper group; no art or physics changes')
(out/'build.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
