import sys,hashlib,json
from pathlib import Path
source=Path(sys.argv[1]).read_text();expected='a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4';assert hashlib.sha256(source.encode()).hexdigest()==expected
code=Path(__file__).with_name('ground-contact.js').read_text();pairs=[]
def add(a,b):assert source.count(a)==1,a;pairs.append((a,b))
anchor='const ruinMesh=gl?pillar():null;';add(anchor,anchor+'\n'+code)
old='if(g!==null)draw(ruinMesh,model(x,g,z,.7+hash(i,2)*.5,i));'
new='if(g!==null){const s=.7+hash(i,2)*.5,w=model(x,g,z,s,i),contact=groundedPillarMesh(x,g,z,s,i);if(contact){gl.uniform1i(u.artGroundMode,1);gl.uniform2fv(u.artGroundProfile,contact.profile);draw(ruinUpperMesh,w);gl.uniform1i(u.artGroundMode,0);draw(contact.lower,w)}else draw(ruinMesh,w)}'
add(old,new)
add('flat out vec2 vMetalAnchor;void main(){','flat out vec2 vMetalAnchor;out vec2 vGroundUY;flat out int vGroundSide;void main(){')
add('vMetalAnchor=m[3].xz;','vMetalAnchor=m[3].xz;vGroundUY=vec2(dot(p.xz,vec2(-n.z,n.x))>0.?1.:0.,p.y);vGroundSide=abs(n.y-.2)<.00001?int(floor((atan(n.z,n.x)+6.28318531)/1.04719755))%6:-1;')
add('flat in vec2 vMetalAnchor;out vec4 o;','flat in vec2 vMetalAnchor;in vec2 vGroundUY;flat in int vGroundSide;uniform int artGroundMode;uniform vec2 artGroundProfile[48];out vec4 o;')
marker='o=vec4(pow(max(color,0.),vec3(.92)),1.);'
clip="""// Clip exact original side rasterization only BELOW the actual contact curve.
 // All previous derivative-dependent material/light calculations remain before discard.
 if(artGroundMode==1&&artClass==1&&vGroundSide>=0&&vGroundUY.y<.80001){
  int q=vGroundSide*8;float u0=clamp(vGroundUY.x,0.,1.),bottom=artGroundProfile[q].y;
  for(int k=0;k<7;k++){vec2 A=artGroundProfile[q+k],B=artGroundProfile[q+k+1];if(B.x>A.x&&u0>=A.x&&u0<=B.x){bottom=mix(A.y,B.y,clamp((u0-A.x)/(B.x-A.x),0.,1.));break;}}
  if(vGroundUY.y<bottom)discard;
 }
 """
add(marker,clip+marker)
old='artAirEnabled:gl.getUniformLocation(meshP,\'artAirEnabled\')}'
add(old,old[:-1]+",artGroundMode:gl.getUniformLocation(meshP,'artGroundMode'),artGroundProfile:gl.getUniformLocation(meshP,'artGroundProfile[0]')}")
add('const artShardData=new Float32Array(24);','const artShardData=new Float32Array(24);if(gl){gl.useProgram(meshP);gl.uniform1i(u.artGroundMode,0);gl.uniform2fv(u.artGroundProfile,new Float32Array(96));}')
dst=source
for a,b in pairs:dst=dst.replace(a,b)
rev=dst
for a,b in reversed(pairs):assert rev.count(b)==1;rev=rev.replace(b,a)
assert rev==source
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);(out/'Veil10-Ground.html').write_text(dst)
result=dict(sourceSHA256=expected,candidateSHA256=hashlib.sha256(dst.encode()).hexdigest(),sourceReversalExact=True,bytes=len(dst.encode()),deltaBytes=len(dst.encode())-len(source.encode()),onlyChanges=['exact original side and top raster geometry, explicit lower-profile discard','actual conforming bottom plus below-original-plane extension mesh','per-cell bounded buffer cache','same original model matrix and xz'],sourceMovementUnchanged=True,sourceTopAndMaterialsUnchanged=True,rejectedR1='f759c17014fa30800a2bdccd02891e55c115375b1cdb2577bfe6cd2b9546d2a9')
(out/'build.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
