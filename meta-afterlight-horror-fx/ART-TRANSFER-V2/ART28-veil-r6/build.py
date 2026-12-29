#!/usr/bin/env python3
"""ART28: deterministic multiscale weathered stone, exact Veil5 basis."""
import hashlib,sys,json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
PIN='9ec2492af78e7d678b18c5e803a265f620972924b973f59d159d2a7d69eea9f6'
src,dst=map(Path,sys.argv[1:3]);raw=src.read_bytes();sha=lambda s:hashlib.sha256(s).hexdigest();assert sha(raw)==PIN
s=raw.decode();changes=[]
def once(a,b,label):
 global s
 assert s.count(a)==1,(label,s.count(a))
 changes.append(dict(before=a,after=b,label=label));s=s.replace(a,b,1)
# A world-coordinate adaptation of the donor material worker's *actual* hash,
# cubic interpolation, R four octave ratio/weights, and stone frequency groups.
# Filter by true projected world footprint, not camera-dependent reseeding.
# Only existing up-facing terrain faces; not pillars, player, collectibles or sky.
# ESSL default fragment integer precision is insufficient for the donor's 32-bit hash.
once(r"const meshFS=`#version 300 es\nprecision highp float;",r"const meshFS=`#version 300 es\nprecision highp float;precision highp int;","explicit full 32-bit GLSL integer precision")
func="""uniform float artStoneEnabled;
uint stoneHash(ivec2 p,uint seed){
 uint a=uint(p.x)*374761393u+uint(p.y)*668265263u+seed*1442695041u;
 a=(a^(a>>13u))*1274126177u; return a^(a>>16u);
}
float stoneLattice(ivec2 p,uint seed){return float(stoneHash(p,seed))/4294967295.;}
vec3 stoneOctave(vec2 pos,float foot,vec2 freq,uint seed){
 // The same cubic noise as the source worker, with analytic metric derivatives.
 float w=1.-smoothstep(.20,.50,foot*max(freq.x,freq.y));
 if(w<=0.) return vec3(0.);
 vec2 p=pos*freq,f=fract(p); ivec2 i=ivec2(floor(p));
 vec2 u=f*f*(3.-2.*f),du=6.*f*(1.-f);
 float a=stoneLattice(i,seed),b=stoneLattice(i+ivec2(1,0),seed);
 float c=stoneLattice(i+ivec2(0,1),seed),d=stoneLattice(i+ivec2(1,1),seed);
 float v=mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
 vec2 grad=vec2(mix(b-a,d-c,u.y)*du.x,mix(c-a,d-b,u.x)*du.y)*freq;
 return vec3(v-.5,grad)*w;
}
vec3 stoneBand(vec2 pos,float foot,vec2 freq,uint seed){
 return stoneOctave(pos,foot,freq,seed)*.50+
 stoneOctave(pos,foot,freq*2.17,seed+11u)*.27+
 stoneOctave(pos,foot,freq*4.13,seed+23u)*.15+
 stoneOctave(pos,foot,freq*9.27,seed+37u)*.08;
}
void main()"""
once("uniform vec4 artShards[6];void main()","uniform vec4 artShards[6];"+func,"multiscale stone functions")
once("vec3 n=normalize(vN);float sun=max(dot(n,normalize(vec3(-.4,.85,.25))),0.);", """vec3 n=normalize(vN);vec3 stoneColor=vC;
float foot=max(length(dFdx(vP.xz)),length(dFdy(vP.xz)));
if(artStoneEnabled>.5 && artClass==0 && n.y>.8){
 vec2 p=vP.xz;
 // Four metric detail groups, donor material roles rather than tiled RGB imagery:
 // large damp mineral discoloration, masonry grain, fine relief, shallow pores.
 vec3 broad=stoneBand(p,foot,vec2(1.4),266u);
 vec3 weather=stoneBand(p,foot,vec2(3.4),92u);
 vec3 fine=stoneBand(p,foot,vec2(22.,21.),74u);
 vec3 pore=stoneBand(p,foot,vec2(85.,83.),152u);
 float pit=clamp((-.14-pore.x)*7.,0.,1.);
 float gain=clamp(1.+broad.x*.72+weather.x*.66+fine.x*.40-.12*pit,.62,1.32);
 // Preserve the target's blue-green stone palette; no full-scene LUT.
 stoneColor=clamp(vC*gain*(vec3(1.)+vec3(.19,.025,-.12)*weather.x),0.,1.);
 vec2 relief=weather.yz*.0036+fine.yz*.005;
 if(pit>0. && pit<1.)relief+=pore.yz*.0175;
 float slope=length(relief);if(slope>.27)relief*=.27/slope;
 n=normalize(n-vec3(relief.x,0.,relief.y));
}
float sun=max(dot(n,normalize(vec3(-.4,.85,.25))),0.);""","world-scale albedo and analytic microrelief on stone receiver")
once("vec3 color=vC*lit;","vec3 color=stoneColor*lit;","base stone reflectance only")
once("artShards:gl.getUniformLocation(meshP,'artShards[0]')","artShards:gl.getUniformLocation(meshP,'artShards[0]'),artStoneEnabled:gl.getUniformLocation(meshP,'artStoneEnabled')","stone toggle")
once("gl.uniform1f(u.artEnabled,1);gl.uniform1i(u.artClass,0);","gl.uniform1f(u.artEnabled,1);gl.uniform1f(u.artStoneEnabled,1);gl.uniform1i(u.artClass,0);","separate stone enable; prior ART06 remains active")
reverse=s
for c in reversed(changes):assert reverse.count(c['after'])==1;reverse=reverse.replace(c['after'],c['before'],1)
assert reverse.encode()==raw
# Explicit invariants: the original collection pulse/lifecycle and lighting upload are unchanged.
for old in ["for(const q of targets){const a=q.id*4;artShardData[a]=q.x;artShardData[a+1]=q.y+1.9+Math.sin(t*2+q.id)*.22;artShardData[a+2]=q.z;artShardData[a+3]=q.done?0:1;}","float fall=reach*reach/(1.+.31*d2);","color+=warm*(reflectance*receive*(metal?.76:.95)+gloss*(metal?.48:.075))*fall*pulse;"]:
 assert old in s and old in reverse
dst.write_bytes(s.encode())
d=dict(parentSHA256=PIN,candidateSHA256=sha(s.encode()),parentBytes=len(raw),candidateBytes=len(s.encode()),sourceReversalExact=True,artRegistry=['ART28'],previousART06SourceLogicUnchanged=True,changes=[dict(label=c['label'],beforeSHA256=sha(c['before'].encode()),afterSHA256=sha(c['after'].encode())) for c in changes])
(dst.parent/'build.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2))

