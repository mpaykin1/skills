#!/usr/bin/env python3
"""ART37: localized alloy/corrosion/wear for the existing ART06 metal-like ruin class."""
import hashlib,sys,json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
PIN='f21d766ba6d378fbfe113105cc139242565e73a61e94137d59587f92f6e1a43d'
src,dst=map(Path,sys.argv[1:3]);raw=src.read_bytes();sha=lambda s:hashlib.sha256(s).hexdigest();assert sha(raw)==PIN
s=raw.decode();changes=[]
def once(a,b,label):
 global s
 assert s.count(a)==1,(label,s.count(a))
 changes.append(dict(before=a,after=b,label=label));s=s.replace(a,b,1)
# Existing independent receiver class (ART06) is the only allowed target.
assert 'bool metal=artClass==1;' in s and 'gl.uniform1i(u.artClass,1);for(let i=0;i<24;i++)' in s
once("out vec3 vN,vC,vP;void main(){vec4 w=m*vec4(p,1.);vP=w.xyz;","out vec3 vN,vC,vP;flat out vec2 vMetalAnchor;void main(){vec4 w=m*vec4(p,1.);vMetalAnchor=m[3].xz;vP=w.xyz;","stable model anchor, not geometry")
once("in vec3 vN,vC,vP;out vec4 o;","in vec3 vN,vC,vP;flat in vec2 vMetalAnchor;out vec4 o;","model-local family anchor")
once("uniform float artStoneEnabled;","uniform float artStoneEnabled,artMetalEnabled;","independent metal toggle")
once("void main(){vec3 n=normalize(vN);vec3 stoneColor=vC;", """vec3 metalBand(vec2 p,float f,vec2 freq,uint seed){
 // Exact worker's rust-pipe F weights, different from the masonry R kernel.
 return stoneOctave(p,f,freq,seed)*.53+
 stoneOctave(p,f,freq*2.13,seed+11u)*.28+
 stoneOctave(p,f,freq*4.87,seed+27u)*.13+
 stoneOctave(p,f,freq*11.,seed+43u)*.06;
}
void main(){vec3 n=normalize(vN);vec3 stoneColor=vC;
float metalSpecPower=32.,metalSpecAmp=.3,metalLocalPower=36.,metalLocalAmp=.48;
vec3 metalSpecTint=vec3(.19,.48,.52);""","donor rust-pipe filter and default unchanged old specular values")
once("float sun=max(dot(n,normalize(vec3(-.4,.85,.25))),0.);float edge=pow(max(0.,1.-abs(fract(vP.y*2.)-.5)*2.),12.);float lit=", """float sun=max(dot(n,normalize(vec3(-.4,.85,.25))),0.);float edge=pow(max(0.,1.-abs(fract(vP.y*2.)-.5)*2.),12.);
vec2 mUV=vec2(dot(vP.xz,vec2(.70710678)),vP.y);
float mFoot=max(length(dFdx(mUV)),length(dFdy(mUV)));
if(artMetalEnabled>.5 && artClass==1){
 // Stable deterministic alloys on old ruin fixtures. World metric axial streaks
 // use the source worker's anisotropic rust seeds; no angular UV seam.
 ivec2 anchor=ivec2(floor(vMetalAnchor*4.+.5));
 float family=stoneLattice(anchor,271u);
 uint seed=stoneHash(anchor,73u)&65535u;
 float fade=1.-smoothstep(.07,.22,mFoot);
 float m=.5+metalBand(mUV,mFoot,vec2(4.2,5.2),seed+29u).x;
 float st=.5+metalBand(mUV,mFoot,vec2(31.,2.),seed+44u).x;
 float fine=.5+metalBand(mUV,mFoot,vec2(67.,57.),seed+83u).x;
 // Donor F/I oxidation and transition masks; less rust bias on Veil than donor rust-pipe.
 float B=clamp((m-.46)*4.+(st-.47)*1.65+.04,0.,1.);
 float oxide=smoothstep(.37,.59,B);
 float transition=1.-clamp(abs(B-.45)*10.,0.,1.);
 // Preserve original ring motif. Polish occurs only at old ridges/exposed spots.
 float wear=(1.-oxide)*clamp(edge*.94+max(0.,fine-.55)*1.5,0.,1.);
 bool copper=family<.26,brass=family>=.26&&family<.52;
 vec3 alloy=copper?vec3(140.,78.,44.)/255.:brass?vec3(194.,154.,82.)/255.:vec3(.48,.58,.63);
 vec3 tarnish=copper?vec3(.14,.33,.28):brass?vec3(.28,.24,.12):vec3(115.,69.,46.)/255.;
 vec3 c=mix(vC,alloy,.055+.52*wear);
 c=mix(c,tarnish,oxide*.66);
 c*=1.-transition*.20;
 stoneColor=mix(vC,clamp(c,0.,1.),fade);
 float rough=mix(.62,.94,oxide); rough=mix(rough,.38,wear);
 // Material-specific local lobe, preserving every existing light transform/range/lifecycle.
 metalSpecPower=mix(32.,mix(65.,9.,rough),fade);
 metalSpecAmp=mix(.3,mix(.20,.60,wear)*(1.-.65*oxide),fade);
 metalSpecTint=mix(vec3(.19,.48,.52),mix(vec3(.19,.48,.52),alloy,.87*wear),fade);
 metalLocalPower=mix(36.,mix(70.,10.,rough),fade);
 metalLocalAmp=mix(.48,mix(.24,.70,wear)*(1.-.65*oxide),fade);
}
float lit=""","source-authentic localized alloys/patina, polished ring wear and spec response")
once("normalize(eye-vP))),32.);color+=vec3(.19,.48,.52)*spec*.3;","normalize(eye-vP))),metalSpecPower);color+=metalSpecTint*spec*metalSpecAmp;","directional lobe only on metal via unchanged default")
once("metal?36.:8.);","metal?metalLocalPower:8.);","reuse ART06 local source; vary metal lobe, stone unchanged")
once("gloss*(metal?.48:.075)","gloss*(metal?metalLocalAmp:.075)","reuse ART06 local source; vary metal response, stone unchanged")
once("artStoneEnabled:gl.getUniformLocation(meshP,'artStoneEnabled')","artStoneEnabled:gl.getUniformLocation(meshP,'artStoneEnabled'),artMetalEnabled:gl.getUniformLocation(meshP,'artMetalEnabled')","metal uniform")
once("gl.uniform1f(u.artStoneEnabled,1);gl.uniform1i(u.artClass,0);","gl.uniform1f(u.artStoneEnabled,1);gl.uniform1f(u.artMetalEnabled,1);gl.uniform1i(u.artClass,0);","new layer independently enabled")
reverse=s
for c in reversed(changes):assert reverse.count(c['after'])==1;reverse=reverse.replace(c['after'],c['before'],1)
assert reverse.encode()==raw
for q in ["for(const q of targets){const a=q.id*4;artShardData[a]=q.x;artShardData[a+1]=q.y+1.9+Math.sin(t*2+q.id)*.22;artShardData[a+2]=q.z;artShardData[a+3]=q.done?0:1;}","float fall=reach*reach/(1.+.31*d2);","if(artStoneEnabled>.5 && artClass==0 && n.y>.8)","stoneColor=clamp(vC*gain*(vec3(1.)+vec3(.19,.025,-.12)*weather.x),0.,1.);"]:
 assert q in s and q in reverse
dst.write_bytes(s.encode())
d=dict(parentSHA256=PIN,candidateSHA256=sha(s.encode()),parentBytes=len(raw),candidateBytes=len(s.encode()),sourceReversalExact=True,artRegistry=['ART37'],targetExistingClass='ART06 metal-like ruin fixtures class 1; R4 had no physically based metal metadata',previousART06LightSourcesAndART28CodePreserved=True,changes=[dict(label=c['label'],beforeSHA256=sha(c['before'].encode()),afterSHA256=sha(c['after'].encode())) for c in changes])
(dst.parent/'build.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2))

