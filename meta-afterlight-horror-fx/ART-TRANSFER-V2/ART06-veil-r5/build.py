#!/usr/bin/env python3
"""A06: transfer the mechanism of bounded warm source pools to existing six collectibles.
Requires exact owner Veil R4; preserve baseline bytes outside the three allowed render sites.
"""
import hashlib,sys,json,difflib
from pathlib import Path
if not __debug__:raise SystemExit("Assertions required; do not use -O")
pin='c71a182be33e11f1cf8ec4df5c72eb63485292c68dc30e430d2a44ad1485f7e4'
src=Path(sys.argv[1]);dst=Path(sys.argv[2]);raw=src.read_bytes()
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(raw)==pin
s=raw.decode()
changes=[]
def once(old,new,label):
 global s
 assert s.count(old)==1,(label,s.count(old))
 changes.append(dict(label=label,old=old,new=new))
 s=s.replace(old,new,1)
# Do not change geometry, movement, route, camera, sky, fog, particles or platform code.
old='uniform float time,light;uniform vec3 eye;void main()'
once(old,'uniform float time,light;uniform vec3 eye;uniform int artClass;uniform float artEnabled;uniform vec4 artShards[6];void main()','material shader declarations')
old='color+=vec3(.19,.48,.52)*spec*.3;float dist=length(eye-vP);'
new="""color+=vec3(.19,.48,.52)*spec*.3;
// ART06 / A06: local warm lantern-like core, cold environment. A shard already exists
// in this world and its actual current render transform supplies a bounded source.
// The ground is diffuse; aged ruin surfaces show a narrow glint, never global tint.
if(artEnabled>0.5){
  if(artClass==0||artClass==1){
    vec3 nn=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(nn,n)<0.)nn=-nn;
    bool metal=artClass==1;
    vec3 normal=metal?n:nn;
    vec3 cameraDir=normalize(eye-vP);
    vec3 warm=vec3(1.,.50,.22);
    for(int i=0;i<6;i++){
      vec4 lamp=artShards[i];
      vec3 delta=lamp.xyz-vP;
      float d2=dot(delta,delta);
      if(lamp.w>0.5 && d2<36.){
        vec3 L=delta*inversesqrt(max(d2,.0001));
        float reach=1.-d2/36.;
        float fall=reach*reach/(1.+.31*d2);
        float receive=max(dot(normal,L),0.);
        float pulse=.94+.06*sin(time*2.+float(i));
        float gloss=pow(max(dot(normal,normalize(L+cameraDir)),0.),metal?36.:8.);
        vec3 reflectance=metal?vec3(.80,.66,.44):vec3(.66,.62,.55);
        color+=warm*(reflectance*receive*(metal?.76:.95)+gloss*(metal?.48:.075))*fall*pulse;
      }
    }
  }else if(artClass==2 && vC.r>.25){
    // The top facet is the warm luminous core; the blue lower crystal remains recognisable.
    color=mix(color,vec3(.66,.34,.105),.88)+.028*sin(time*2.);
  }
}
float dist=length(eye-vP);"""
once(old,new,'bounded source/receiver material shading only')
old="light:gl.getUniformLocation(meshP,'light')}:null;"
once(old,"light:gl.getUniformLocation(meshP,'light'),artClass:gl.getUniformLocation(meshP,'artClass'),artEnabled:gl.getUniformLocation(meshP,'artEnabled'),artShards:gl.getUniformLocation(meshP,'artShards[0]')}:null;const artShardData=new Float32Array(24);","three rendering uniforms")
old="gl.uniform1f(u.light,lightning);for(const chunk of chunks.values())draw(chunk,identity);for(let i=0;i<24;i++){"
new="""gl.uniform1f(u.light,lightning);
for(const q of targets){const a=q.id*4;artShardData[a]=q.x;artShardData[a+1]=q.y+1.9+Math.sin(t*2+q.id)*.22;artShardData[a+2]=q.z;artShardData[a+3]=q.done?0:1;}
gl.uniform4fv(u.artShards,artShardData);gl.uniform1f(u.artEnabled,1);gl.uniform1i(u.artClass,0);
for(const chunk of chunks.values())draw(chunk,identity);gl.uniform1i(u.artClass,1);for(let i=0;i<24;i++){"""
once(old,new,'upload exact existing bob-transform and lifecycle per frame')
old="}for(const q of targets)if(!q.done)draw(shardMesh,model(q.x,q.y+1.9+Math.sin(t*2+q.id)*.22,q.z,1.15,t*.5+q.id));draw(playerMesh,"
new="}gl.uniform1i(u.artClass,2);for(const q of targets)if(!q.done)draw(shardMesh,model(q.x,q.y+1.9+Math.sin(t*2+q.id)*.22,q.z,1.15,t*.5+q.id));gl.uniform1i(u.artClass,3);draw(playerMesh,"
once(old,new,'separate source/receiver/untouched player materials')
# reversible exact base, compact source no external library
reverse=s
for c in reversed(changes):
 assert reverse.count(c['new'])==1
 reverse=reverse.replace(c['new'],c['old'],1)
assert reverse.encode()==raw
dst.write_bytes(s.encode())
meta=dict(sourceSHA256=pin,candidateSHA256=sha(s.encode()),sourceBytes=len(raw),candidateBytes=len(s.encode()),sourceReversalExact=True,
 changes=[dict(label=x['label'],beforeSHA256=sha(x['old'].encode()),afterSHA256=sha(x['new'].encode())) for x in changes],
 artRegistry=['ART06'],scope='actual shard-centred, bounded warm source pool and per-receiver contrast; original level/mechanics, camera, platform, sky, particles, fog preserved by exact reverse patch')
(dst.parent/'build.json').write_text(json.dumps(meta,indent=2)+'\n')
print(json.dumps(meta,indent=2))

