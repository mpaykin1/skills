#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);s=src.read_text();sha=lambda x:hashlib.sha256(x.encode()).hexdigest()
base='4b5958b74fabd0c09308e846c6c282fed83123137cc24e04a6d86caefbfb3cea';assert sha(s)==base
r=s;patches=[]
def add(a,b):
 global r
 assert r.count(a)==1,(a,r.count(a));r=r.replace(a,b);patches.append((a,b))
g=Path(__file__).with_name('mark-glsl.txt').read_text()
add('uniform int artGroundMode,artBevelEnabled,artEngraveEnabled;','uniform int artGroundMode,artBevelEnabled,artEngraveEnabled,artMarkEnabled;')
add('void main(){vec3 n=normalize(vN);vec3 stoneColor=vC;',g+'\nvoid main(){vec3 n=normalize(vN);vec3 stoneColor=vC;')
add('float mFoot=max(length(dFdx(mUV)),length(dFdy(mUV)));','''float mFoot=max(length(dFdx(mUV)),length(dFdy(mUV)));
vec2 markUV=vec2((vGroundUY.x-.5)*.35,vGroundUY.y-1.61);
float markFoot=max(length(dFdx(markUV)),length(dFdy(markUV)));''')
add(' metalLocalAmp=mix(.48,mix(.24,.70,wear)*(1.-.65*oxide),fade);',''' metalLocalAmp=mix(.48,mix(.24,.70,wear)*(1.-.65*oxide),fade);
 // Only the old darker flat source facets, not the true engraved relief,
 // ground, top bevel, or other material. Non-emissive aged pigment.
 uint markSlot=stoneHash(anchor,181u);
 int markSide=int((markSlot/5u)%3u)*2;
 bool markFace=markSlot%5u!=0u&&(vGroundSide==markSide||(markSlot%11u==0u&&vGroundSide==(markSide+2)%6));
 if(artMarkEnabled==1&&vGroundSide>=0&&markFace&&abs(markUV.x)<.139&&abs(markUV.y)<.131&&markFoot<.105){
  uint code=stoneHash(anchor,193u)%100u;
  uint ms=seed+uint(vGroundSide)*1327u;
  float ink=markCoverage(markUV,markFoot,ms,code,oxide);
  if(ink>0.){
   float a=ink*(.57+.18*(1.-oxide));
   vec3 pigment=mix(vec3(.43,.45,.40),vec3(.58,.54,.42),family);
   pigment*=.82+.18*(1.-oxide);
   stoneColor=mix(stoneColor,pigment,a);
   metalSpecAmp*=1.-a*.57;metalLocalAmp*=1.-a*.57;
  }
 }''')
add("artEngraveEnabled:gl.getUniformLocation(meshP,'artEngraveEnabled')","artEngraveEnabled:gl.getUniformLocation(meshP,'artEngraveEnabled'),artMarkEnabled:gl.getUniformLocation(meshP,'artMarkEnabled')")
add("gl.uniform1i(u.artEngraveEnabled,1);gl.uniform2fv","gl.uniform1i(u.artEngraveEnabled,1);gl.uniform1i(u.artMarkEnabled,1);gl.uniform2fv")
rev=r
for a,b in reversed(patches):
 assert rev.count(b)==1,b;rev=rev.replace(b,a)
assert rev==s
# Only fragment material code and uniform plumbing.
assert r[r.index('function vertex('):]==s[s.index('function vertex('):]
out.mkdir(parents=True,exist_ok=True);(out/'Veil15-Marks.html').write_text(r)
proof=dict(sourceSHA256=base,candidateSHA256=sha(r),bytes=len(r.encode()),addedBytes=len(r.encode())-len(s.encode()),sourceReversalExact=True,geometryPhysicsAndRenderRestExact=True,scope='Sparse actual flat source unengraved dark facet material only, original procedural vector serial mark V00-V99, weathered non-emissive pigment, no external textures/fonts.')
(out/'build.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2))
