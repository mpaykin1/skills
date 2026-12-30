#!/usr/bin/env python3
"""ART47 exact Veil7 local depth/height air path. Preserve old near and all mechanics."""
import hashlib,sys,json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
PIN='d9d75c87552de21a528c8e8f74a1ac2c4a2a4cebcdba12c05e09184ee4f951aa'
src,dst=map(Path,sys.argv[1:3]);raw=src.read_bytes();sha=lambda x:hashlib.sha256(x).hexdigest();assert sha(raw)==PIN
s=raw.decode();changes=[]
def once(a,b,label):
 global s
 assert s.count(a)==1,(label,s.count(a))
 changes.append(dict(before=a,after=b,label=label));s=s.replace(a,b,1)
once("uniform float artStoneEnabled,artMetalEnabled;","uniform float artStoneEnabled,artMetalEnabled,artAirEnabled;","independent atmosphere toggle")
once("void main(){vec3 n=normalize(vN);vec3 stoneColor=vC;","""// Inspired by the donor A02 actual physical view-segment exponential air integral.
// No screenshot blend or second fog pass. Integral of exp(-max(0,h)/scale)
// along the true segment, including crossings of the low-terrace datum.
float airMeanLayer(float eyeHeight,float receiverHeight){
 float lo=(min(eyeHeight,receiverHeight)-.65)/1.75;
 float hi=(max(eyeHeight,receiverHeight)-.65)/1.75;
 float span=hi-lo;
 if(span<.0001)return exp(-max(0.,(lo+hi)*.5));
 if(hi<=0.)return 1.;
 if(lo>=0.)return (exp(-lo)-exp(-hi))/span;
 return (-lo+1.-exp(-hi))/span;
}
void main(){vec3 n=normalize(vN);vec3 stoneColor=vC;""","analytic height-related optical integral from actual donor principle")
once("float dist=length(eye-vP);float fog=1.-exp(-pow(dist*.019,1.7));color=mix(color,vec3(.018,.08,.11)+light*vec3(.1,.19,.22),clamp(fog,0.,.93));","""float dist=length(eye-vP);float fog=1.-exp(-pow(dist*.019,1.7));
if(artAirEnabled>.5 && (artClass==0||artClass==1) && dist>18.){
 // The existing authored distance-only fog is retained in the protected foreground.
 // On actual world geometry mid/far, adapt its optical depth by the integrated low
 // atmospheric layer; one color transport (not a second haze overlay).
 float oldTr=1.-clamp(fog,0.,.93);
 float low=airMeanLayer(eye.y,vP.y);
 float gate=smoothstep(18.,36.,dist);
 float tau=clamp(-log(oldTr)*(.76+.28*low)+.010*dist*low,0.,-log(.12));
 float tr=mix(oldTr,exp(-tau),gate);
 float lowReceiver=1.-smoothstep(2.5,5.4,vP.y);
 float depthHue=smoothstep(25.,72.,dist)*lowReceiver*(.48+.52*low);
 vec3 air=vec3(.018,.08,.11)+light*vec3(.1,.19,.22)+gate*depthHue*vec3(.0068,.01836,.02312);
 color=mix(color,air,1.-tr);
}else{
 color=mix(color,vec3(.018,.08,.11)+light*vec3(.1,.19,.22),clamp(fog,0.,.93));
}""","single path height/depth air transfer; exact protected branch")
once("artMetalEnabled:gl.getUniformLocation(meshP,'artMetalEnabled')","artMetalEnabled:gl.getUniformLocation(meshP,'artMetalEnabled'),artAirEnabled:gl.getUniformLocation(meshP,'artAirEnabled')","new air uniform")
once("gl.uniform1f(u.artMetalEnabled,1);gl.uniform1i(u.artClass,0);","gl.uniform1f(u.artMetalEnabled,1);gl.uniform1f(u.artAirEnabled,1);gl.uniform1i(u.artClass,0);","independent air layer enabled")
reverse=s
for q in reversed(changes):assert reverse.count(q['after'])==1;reverse=reverse.replace(q['after'],q['before'],1)
assert reverse.encode()==raw
# All previous effect and material source paths must remain identical.
for t in ["float fall=reach*reach/(1.+.31*d2);","if(artStoneEnabled>.5 && artClass==0 && n.y>.8)","if(artMetalEnabled>.5 && artClass==1)","float oxide=smoothstep(.37,.59,B);","for(const q of targets){const a=q.id*4;artShardData[a]=q.x;artShardData[a+1]=q.y+1.9+Math.sin(t*2+q.id)*.22;artShardData[a+2]=q.z;artShardData[a+3]=q.done?0:1;}"]:
 assert t in s and t in reverse
dst.write_bytes(s.encode());d=dict(parentSHA256=PIN,candidateSHA256=sha(s.encode()),parentBytes=len(raw),candidateBytes=len(s.encode()),sourceReversalExact=True,artRegistry=['ART47'],previousART06ART28ART37SourcePreserved=True,nearExactProtectionMeters=18,changes=[dict(label=q['label'],beforeSHA256=sha(q['before'].encode()),afterSHA256=sha(q['after'].encode())) for q in changes])
(dst.parent/'build.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2))

