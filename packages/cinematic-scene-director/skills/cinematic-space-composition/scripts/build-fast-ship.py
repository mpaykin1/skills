#!/usr/bin/env python3
"""Add exactly one authored S09 model to the SHA-pinned S09 cargo checkpoint."""
from pathlib import Path
import hashlib, sys, json, gzip
here=Path(__file__).resolve().parent
if len(sys.argv)!=2: raise SystemExit('Usage: python3 build-fast-ship.py OUTPUT.html')
base=here.parent/'examples/CinematicSpace_S09_cargo_convoy.html'
old=base.read_bytes()
assert hashlib.sha256(old).hexdigest()=='96ade3a944408d9b472a52cee2033b21b5a852e66a70b84293f2f3233f635f44'
s=old.decode('utf-8')
def change(needle,repl):
 global s
 assert s.count(needle)==1,needle
 s=s.replace(needle,repl)
model=(here.parent/'source/small-fast-s09.mjs').read_text().rstrip().replace('export function ','function ').replace('export const ','const ')+'\n\n'
drawing="""
let fast09Levels;
function setupFast09(){fast09Levels=[true,false].map(high=>{const data=buildFast09(high),v=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);for(const [i,size,off] of [[0,3,0],[1,3,12],[2,1,24]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,28,off)}return {va:v,n:data.length/7}});gl.bindVertexArray(vao)}
function drawFast09Solo(){gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(hullProgram);const u=hullU;gl.uniform2f(u.res,c.width,c.height);gl.uniform1f(u.time,t);gl.uniform1f(u.dist,12.8*zoom/Math.max(1,Math.min(1.46,c.width/c.height)));gl.uniform1f(u.quality,scale);gl.uniform1f(u.composed,1);gl.uniform4f(u.placement,0,0,0,1);gl.uniform3f(u.attitude,.42+pitch*.72+.045*Math.sin(t*.21),-.40+yaw*.85+.092*Math.sin(t*.23),-.19+.032*Math.sin(t*.19));gl.uniform3f(u.tint,.91,1.,1.065);gl.bindVertexArray(fast09Levels[0].va);gl.drawArrays(gl.TRIANGLES,0,fast09Levels[0].n);gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao)}
"""
integration=""" // S09: two independently banking couriers between structures. Share the original hull program
 // and opaque depth pass, one immutable GPU mesh per LOD. Original placements above are unmodified.
 gl.uniform3f(hullU.tint,.91,1.,1.065);
 for(let i=0;i<fast09Lanes.length;i++){const v=fast09Pose(i,t,portrait);set(hullU,v[0],v[1],v[2],v[3],v[4],v[5],v[6],v[7]);mesh(fast09Levels[1]);}
"""
change('Cinematic Space · S09 · Industrial convoy','Cinematic Space · S10 · Малый быстрый корабль')
change('view==3||view==5||view==9','view==3||view==5||view==9||view==10')
change('const SpaceComposition={',model+drawing+'\nconst SpaceComposition={')
change(' // Focal fighter: gentle banking',integration+' // Focal fighter: gentle banking')
change('setupCargo08();orbitalAssets','setupCargo08();setupFast09();orbitalAssets')
change('else if(mode===9){drawCargoSolo()}else','else if(mode===9){drawCargoSolo()}else if(mode===10){drawFast09Solo()}else')
change('(mode+1)%10','(mode+1)%11')
change('Math.min(9,v|0)','Math.min(10,v|0)')
dst=Path(sys.argv[1])
if dst.resolve()==base.resolve(): raise SystemExit('Do not overwrite the baseline')
dst.write_bytes(s.encode())
def meta(d): return [len(d),len(gzip.compress(d,mtime=0)),hashlib.sha256(d).hexdigest()]
print(json.dumps({'base':meta(old),'candidate':meta(dst.read_bytes()),'path':str(dst)},ensure_ascii=False))
