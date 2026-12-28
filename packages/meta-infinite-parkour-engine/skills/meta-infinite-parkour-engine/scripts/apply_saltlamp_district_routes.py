#!/usr/bin/env python3
"""Build v18 exclusively from byte-identified owner v17. Writes a new file; no network."""
from pathlib import Path
import argparse,hashlib
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
if a.source.resolve()==a.output.resolve():p.error('preserve the v17 source')
baseline=a.source.read_bytes()
if hashlib.sha256(baseline).hexdigest()!='551d34aedc8e609ace73acc9a6ca11406f3ca65f204b5fc1fec414224afe6fef':p.error('exact Saltlamp-Row-Parkour-v17 is required')
s=baseline.decode('utf-8');here=Path(__file__).parent
def rep(old,new):
 global s
 if s.count(old)!=1:raise ValueError('ambiguous source anchor: '+old[:80])
 s=s.replace(old,new)
def code(n):return (here/n).read_text().rstrip()+'\n'
rep('function scUpload(g){',code('district_index.js')+'function scUpload(g){')
rep('gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);let o=0;[3,3,3,2,1,1]', 'const packed=packDistrictVertices(f,STRIDE);let ib=null;gl.bufferData(gl.ARRAY_BUFFER,packed?packed.vertices:f,gl.STATIC_DRAW);if(packed){ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed.indices,gl.STATIC_DRAW)}let o=0;[3,3,3,2,1,1]')
rep('return{va,b,n:f.length/STRIDE}}','return{va,b,ib,n:f.length/STRIDE,it:packed?(packed.indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT):0,prior:f.byteLength,after:packed?packed.after:f.byteLength}}')
rep('gl.bindVertexArray(b.va);gl.drawArrays(gl.TRIANGLES,0,b.n)}\nconst pedM', 'gl.bindVertexArray(b.va);if(b.ib)gl.drawElements(gl.TRIANGLES,b.n,b.it,0);else gl.drawArrays(gl.TRIANGLES,0,b.n)}\nconst pedM')
rep('gl.deleteBuffer(C.mesh.b)}','gl.deleteBuffer(C.mesh.b);if(C.mesh.ib)gl.deleteBuffer(C.mesh.ib)}')
# Cache complete live neighbourhoods only. Preserve critical preloads at startup and pinned supports.
rep('const [i,j]=scCell(H.p[0],H.p[2]),wanted=new Set(),pending=[];','const [i,j]=scCell(H.p[0],H.p[2]),sig=i+\':\'+j;if(SC.readyKey===sig&&SC.readyFreed===SC.freed)return;const wanted=new Set(),pending=[];')
rep('continue;scDrop(C)}\n}', 'continue;scDrop(C)}\n if([...wanted].every(id=>SC.tiles.has(id))&&[...SC.tiles.keys()].every(id=>wanted.has(id))){SC.readyKey=sig;SC.readyFreed=SC.freed}\n}')
# Share one genuine world-step between the display loop and replay QA. No second controller.
start=s.index(' v4Pre(raw);const dt=raw*GAME.slow')
end=s.index(' const c1=performance.now();render();',start)
motion=s[start:end]
rep(motion,' advanceParkourWorld(raw);\n')
rep('function loop(now){','function advanceParkourWorld(raw){'+motion+'}\nfunction loop(now){')
transit=code('district_transit.js').replace('gl.deleteBuffer(g.b)}','gl.deleteBuffer(g.b);if(g.ib)gl.deleteBuffer(g.ib)}')
rep('})().catch(e=>',code('district_routes.js')+transit+code('district_climb.js')+'\n})().catch(e=>')
a.output.write_bytes(s.encode());print(a.output,len(a.output.read_bytes()),hashlib.sha256(a.output.read_bytes()).hexdigest())
