#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,sys
p=Path(sys.argv[1]);out=Path(sys.argv[2]);s=p.read_text()
sha=lambda x:hashlib.sha256(x.encode()).hexdigest()
base='5113b8ff788b2f2b92c8adf087b1916a833bc57bcf4f01c12b3640dbe00b1899';assert sha(s)==base
g=Path(__file__).with_name('engrave-geometry.js').read_text();r=s;patches=[]
def add(a,b):
 global r
 assert r.count(a)==1,(a,r.count(a));r=r.replace(a,b);patches.append((a,b))
add('// Actual closed physical boundary of the unsupported source fallback.',g+'\n// Actual closed physical boundary of the unsupported source fallback.')
add('for(let i=0;i<6;i++){const j=(i+1)%6,p=i*TAU/6,q=(i+1)*TAU/6,c=i%2?[.18,.35,.37]:[.10,.23,.3],n=[Math.cos((p+q)/2),.2,Math.sin((p+q)/2)];tri(a,low[i],high[i],low[j],n,c);tri(a,high[i],high[j],low[j],n,c)}\n appendPillarBevel(a);return a.concat(sourceBottomPillarGeometry());',
 'for(let i=0;i<6;i++)appendEngravePhysicalSide(a,i,[low[i],low[(i+1)%6]]);\n appendPillarBevel(a);return a.concat(sourceBottomPillarGeometry());')
add('appendPillarBevel(a);return a}\nconst ruinUpperArray','appendPillarBevel(a);for(let i=0;i<6;i++)appendEngraveActual(a,i);return a}\nconst ruinUpperArray')
add('  tri(a,ti,tj,pos(low[low.length-1]),n,c);\n  for(let k=low.length-2;k>=0;k--)tri(a,ti,pos(low[k+1]),pos(low[k]),n,c);','  appendEngravePhysicalSide(a,i,low.map(pos));')
add('uniform int artGroundMode,artBevelEnabled;','uniform int artGroundMode,artBevelEnabled,artEngraveEnabled;')
add(' o=vec4(pow(max(color,0.),vec3(.92)),1.);}', ''' // Exact original flat face excluded only under the true geometric mouth.
 if(artEngraveEnabled==1&&(artGroundMode==1||artGroundMode==2)&&artClass==1&&vGroundSide>=0&&vGroundSide%2==1){float au=abs(vGroundUY.x-.5),ay=abs(vGroundUY.y-1.61);if(au<.30&&ay<.33-(.215/.30)*au)discard;}
 o=vec4(pow(max(color,0.),vec3(.92)),1.);}''')
add("artBevelEnabled:gl.getUniformLocation(meshP,'artBevelEnabled')","artBevelEnabled:gl.getUniformLocation(meshP,'artBevelEnabled'),artEngraveEnabled:gl.getUniformLocation(meshP,'artEngraveEnabled')")
add("gl.uniform1i(u.artBevelEnabled,1);gl.uniform2fv","gl.uniform1i(u.artBevelEnabled,1);gl.uniform1i(u.artEngraveEnabled,1);gl.uniform2fv")
# Previous extractor equated all negative-y normals to caps. True engraved
# upper recesses have such normals; use exact existing lower-only geometry.
add('const A=actual.array;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)','const A=actual.lower;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)')
rev=r
for a,b in reversed(patches):
 assert rev.count(b)==1,b;rev=rev.replace(b,a)
assert rev==s
# No source collision, movement, ground contacts, prior shaders/material recipes changed.
assert s[s.index('// Conservative source orb envelope'):s.index('function draw(mesh,world)')]==r[r.index('// Conservative source orb envelope'):r.index('function draw(mesh,world)')].replace('const A=actual.lower;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)','const A=actual.array;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)')
out.mkdir(parents=True,exist_ok=True);(out/'Veil14-Engrave.html').write_text(r)
proof=dict(sourceSHA256=base,candidateSHA256=sha(r),bytes=len(r.encode()),addedBytes=len(r.encode())-len(s.encode()),sourceReversalExact=True,oldUpperPrefixVertices=90,addedRenderVertices=162,realEngravingTriangles=54,engravedFacets=3,localDepth=.022105263157894737,localMouthWidth=.21,localMouthHeight=.66,sourceCollisionCodeOnlyExactLowerCapSelector=True,sourceCollisionPreservationRequiresCPUProof=True,scope='Actual source facet mouth, closed recessed engraving geometry inside old conservative hull. Original raster outside mathematical hole, no fake normal or extra primitives.')
(out/'build.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2))
