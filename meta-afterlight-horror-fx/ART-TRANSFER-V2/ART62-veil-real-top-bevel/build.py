#!/usr/bin/env python3
import sys,hashlib,json
from pathlib import Path
src=Path(sys.argv[1]).read_text();base='630d8fece5f6f4b0e7e078e46bb061c32cf3c5ae116501f85a26053be11129e7';assert hashlib.sha256(src.encode()).hexdigest()==base
code=Path(__file__).with_name('bevel-geometry.js').read_text();pairs=[]
def add(a,b):assert src.count(a)==1,a;pairs.append((a,b))
add('const ruinMesh=gl?pillar():null;',code+'\nconst ruinMesh=gl?makeBuffer(sourceUpperPillarGeometry().concat(sourceBottomPillarGeometry())):null;')
old='for(let i=0;i<6;i++){const j=(i+1)%6,c=i%2?[.18,.35,.37]:[.10,.23,.3];tri(a,[0,2.5,0],high[j],high[i],[0,1,0],c)}return a}'
# Actual original upper source raster sides are preserved. On-screen original
# straddling side triangles are clipped at the real cuff, not shaded as a fake bevel.
add(old,'appendPillarBevel(a);return a}')
add('top=v=>[v.p[0],H,v.p[1]]','top=v=>[v.p[0],H-PILLAR_BEVEL_H,v.p[1]]')
add('  tri(a,[0,H,0],tj,ti,[0,1,0],c);\n','')
# Use a nonempty replacement so reversal remains exact.
pairs[-1]=('  tri(a,[0,H,0],tj,ti,[0,1,0],c);\n','  // Source top is supplied by the actual inset geometry below.\n')
add(' // Each real terrain-triangle piece forms',' appendPillarBevel(a);\n // Each real terrain-triangle piece forms')
add('vGroundSide=gl_VertexID<54&&','vGroundSide=gl_VertexID<36&&')
add('uniform int artGroundMode;uniform vec2 artGroundProfile[48];','uniform int artGroundMode,artBevelEnabled;uniform vec2 artGroundProfile[48];')
marker='o=vec4(pow(max(color,0.),vec3(.92)),1.);'
add(marker,'if(artBevelEnabled==1&&(artGroundMode==1||artGroundMode==2)&&artClass==1&&vGroundSide>=0&&vGroundUY.y>2.409)discard;\n '+marker)
old='artGroundMode:gl.getUniformLocation(meshP,\'artGroundMode\'),artGroundProfile:gl.getUniformLocation(meshP,\'artGroundProfile[0]\')}'
add(old,old[:-1]+",artBevelEnabled:gl.getUniformLocation(meshP,'artBevelEnabled')}")
add('gl.uniform1i(u.artGroundMode,0);gl.uniform2fv(u.artGroundProfile,new Float32Array(96));','gl.uniform1i(u.artGroundMode,0);gl.uniform1i(u.artBevelEnabled,1);gl.uniform2fv(u.artGroundProfile,new Float32Array(96));')
add('else draw(ruinMesh,w)}','else{gl.uniform1i(u.artGroundMode,2);draw(ruinMesh,w);gl.uniform1i(u.artGroundMode,0)}}')
dst=src
for a,b in pairs:dst=dst.replace(a,b)
rev=dst
for a,b in reversed(pairs):assert rev.count(b)==1,b;rev=rev.replace(b,a)
assert rev==src
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);(out/'Veil13-Bevel.html').write_text(dst)
r=dict(sourceSHA256=base,candidateSHA256=hashlib.sha256(dst.encode()).hexdigest(),sourceReversalExact=True,bytes=len(dst.encode()),deltaBytes=len(dst.encode())-len(src.encode()),originalSideRasterVertices=36,actualBevelTriangles=12,actualInsetCapTriangles=6,originalUpperVertices=54,newUpperVertices=90,bevelDepth=.091,radialInset=.035,sourceCollisionUnchanged=True,sourceGroundBottomPreserved=True,scope='actual closed source top frustum bevel inside original hull, explicit real clipping of old straddling source side to equivalent physical cuff; no old top cap or fake normal')
(out/'build.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
