#!/usr/bin/env python3
"""ART79: actual metric projection and subpixel stable luminous motes; no new weather."""
import hashlib,sys,json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
PIN='640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a'
src,dst=map(Path,sys.argv[1:3]);raw=src.read_bytes();sha=lambda x:hashlib.sha256(x).hexdigest();assert sha(raw)==PIN
s=raw.decode();changes=[]
def once(a,b,label):
 global s
 assert s.count(a)==1,(label,s.count(a))
 changes.append(dict(before=a,after=b,label=label));s=s.replace(a,b,1)
old="uniform mat4 vp;uniform float time;out float bright;void main(){vec3 p=pos;"
new="""uniform mat4 vp;uniform float time,artParticleEnabled;uniform vec2 particleViewport;
out float bright;
flat out vec2 particleCenter,particleMetric;
flat out float particleSupport;
void main(){vec3 p=pos;"""
once(old,new,"metric point uniforms; old trajectory unchanged")
old="gl_Position=v;gl_PointSize=clamp(150./max(3.,v.w),1.,7.);bright=.5+.5*sin(time+pos.z*2.);"
new="""gl_Position=v;bright=.5+.5*sin(time+pos.z*2.);
particleCenter=vec2(0.);particleMetric=vec2(0.);particleSupport=0.;
if(artParticleEnabled>.5){
 // Original abyss source uses metric .038m particles and perspective scale/-view.z.
 // Stable per-id source-family variation is not a frame-random shimmer.
 uint id=uint(gl_VertexID)*747796405u+2891336453u;
 id=((id^(id>>16u))*2246822519u);id=id^(id>>13u);
 float seed=float(id&1023u)/1023.;
 float depth=max(3.,v.w),focalPx=particleViewport.y*.8660254037844386;
 float corePx=min(3.2,(.026+.024*seed)*focalPx/depth);
 float haloPx=min(8.,(.17825+.10850*seed)*focalPx/depth);
 particleMetric=vec2(corePx,haloPx);
 particleCenter=(v.xy/max(abs(v.w),.0001)*.5+.5)*particleViewport;
 float sigmaCore=max(.58,corePx*.35),sigmaHalo=max(.58,haloPx*.27);
 particleSupport=3.1*max(sigmaCore,sigmaHalo)+.5;
 // Conservative raster envelope; coverage evaluated from true projected center,
 // not gl_PointCoord quantization or point-size snapping. No new depth writes.
 gl_PointSize=clamp(2.*ceil(particleSupport)+1.,3.,19.);
}else gl_PointSize=clamp(150./max(3.,v.w),1.,7.);"""
once(old,new,"stable metric core and halo from actual clip-space depth")
old="precision highp float;in float bright;out vec4 o;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.50,.02,d);o=vec4(vec3(.17,.95,.83)*bright,a*.72);}"
new="""precision highp float;in float bright;out vec4 o;
uniform float artParticleEnabled;
flat in vec2 particleCenter,particleMetric;
flat in float particleSupport;
void main(){
 float alpha;
 if(artParticleEnabled>.5){
  // Gaussian energy is anti-aliased even below one projected pixel. No per-frame
  // random seed, and the same actual center is used for core and halo.
  vec2 d=gl_FragCoord.xy-particleCenter; float r=length(d),r2=dot(d,d);
  float c=particleMetric.x,h=particleMetric.y;
  float sc=max(.58,c*.35),sh=max(.58,h*.27);
  float core=.50*min(1.,c*c/.5184)*exp(-.5*r2/(sc*sc));
  float halo=.22*min(1.,h*h/1.5625)*exp(-.5*r2/(sh*sh));
  alpha=min(.72,(core+halo)*(1.-smoothstep(particleSupport-.5,particleSupport,r)));
 }else{
  float d=length(gl_PointCoord-.5);float a=smoothstep(.50,.02,d);alpha=a*.72;
 }
 o=vec4(vec3(.17,.95,.83)*bright,alpha);
}"""
once(old,new,"continuous subpixel luminous envelope; OFF authored softness exactly")
old="gl.uniform1f(gl.getUniformLocation(particlesP,'time'),t);gl.bindBuffer(gl.ARRAY_BUFFER,pvbo);"
new="gl.uniform1f(gl.getUniformLocation(particlesP,'time'),t);gl.uniform1f(gl.getUniformLocation(particlesP,'artParticleEnabled'),1);gl.uniform2f(gl.getUniformLocation(particlesP,'particleViewport'),canvas.width,canvas.height);gl.bindBuffer(gl.ARRAY_BUFFER,pvbo);"
once(old,new,"actual framebuffer size; no particle spawn/state/geometry edits")
reverse=s
for q in reversed(changes):assert reverse.count(q['after'])==1;reverse=reverse.replace(q['after'],q['before'],1)
assert reverse.encode()==raw
trajectory="vec3 p=pos;p.x+=sin(time*.7+pos.z)*.75;p.y+=sin(time*1.3+pos.x)*.55;p.z+=cos(time*.6+pos.x)*.65;vec4 v=vp*vec4(p,1.);"
positionInit="let particles=[];for(let i=0;i<140;i++){let x=(hash(i,1)-.5)*180,z=(hash(i,2)-.5)*180,y=4+hash(i,3)*13;particles.push(x,y,z)}"
for q in [trajectory,positionInit,"gl.drawArrays(gl.POINTS,0,140)","gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);","if(artAirEnabled>.5 && (artClass==0||artClass==1) && dist>18.)","if(artStoneEnabled>.5 && artClass==0 && n.y>.8)","if(artMetalEnabled>.5 && artClass==1)"]:
 assert q in s and q in reverse
# Explicit highp uint in vertex (ES vertex default highp int but make pin explicit).
# Only one existing particles vertex prefix matches exactly.
old="const particlesP=gl?program(`#version 300 es\\nprecision highp float;"
new="const particlesP=gl?program(`#version 300 es\\nprecision highp float;precision highp int;"
once(old,new,"explicit integer seed precision")
reverse=s
for q in reversed(changes):assert reverse.count(q['after'])==1;reverse=reverse.replace(q['after'],q['before'],1)
assert reverse.encode()==raw
dst.write_bytes(s.encode());d=dict(parentSHA256=PIN,candidateSHA256=sha(s.encode()),parentBytes=len(raw),candidateBytes=len(s.encode()),sourceReversalExact=True,artRegistry=['ART79'],existingParticleCount=140,positionInitUnchanged=True,trajectorySourceUnchanged=True,depthAndBlendingUnchanged=True,previousART06ART28ART37ART47Preserved=True,changes=[dict(label=q['label'],beforeSHA256=sha(q['before'].encode()),afterSHA256=sha(q['after'].encode())) for q in changes])
(dst.parent/'build.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2))

