from pathlib import Path
from hashlib import sha256
import argparse
parser=argparse.ArgumentParser(); parser.add_argument('source',type=Path); parser.add_argument('output',type=Path); parser.add_argument('--probe',type=Path);args=parser.parse_args();p=args.source
here=Path(__file__).resolve().parent
raw=p.read_bytes();assert sha256(raw).hexdigest()=='d627b5730b894f450b8d09bc2b6ad863d4658d5784e06aee2c66194fbf09e490'
s=raw.decode('utf-8')
a=s.index('function* makeCinema3');b=s.index('\n}\n',s.index('sourceSHA:"654d198d',a))+3
pre,body,post=s[:a],s[a:b],s[b:]
def exact(old,new):
 global body
 assert body.count(old)==1, old[:200]
 body=body.replace(old,new)
exact('let fallStartPose=null;',(here/'contact-repair.js').read_text()+'\nlet fallStartPose=null;')
exact('feet=steppingFeet(1,t0,.35),hip=', 'feet=fightFootSupport(1,steppingFeet(1,t0,.35),y0),hip=')
exact("let feet=mode==='idle'?standingFeet(root,yaw):steppingFeet(i,t,mode==='fight'?.35:.43),hip=", "let feet=fightFootSupport(i,mode==='idle'?standingFeet(root,yaw):steppingFeet(i,t,mode==='fight'?.35:.43),yaw),hip=")
# Prevent the late hero/witness torso merge using only world-space clearance;
# both authored paths are preserved, and the fixed witness remains stationary.
exact("function pathAt(i,t){let p=rawPathAt(i,t);if(i<2&&t<2.60){let q=rawPathAt(1-i,t),d=p.clone().sub(q),len=d.length(),min=.54;if(len<min&&len>1e-6)p.addScaledVector(d,(min-len)*.5/len);}return p;}", "function pathAt(i,t){let p=rawPathAt(i,t);if(i<2&&t<2.60){let q=rawPathAt(1-i,t),d=p.clone().sub(q),len=d.length(),min=.54;if(len<min&&len>1e-6)p.addScaledVector(d,(min-len)*.5/len);}if(i===0){let q=rawPathAt(2,t),d=p.clone().sub(q),len=d.length();if(len<.60&&len>1e-6){const correction=len<=.52?.56-len:(.60-len)**2/.16;p.addScaledVector(d,correction/len);}}return p;}")
# Actual surface rather than approximate body spheres; y only, never alter horizontal path or source joint timing.
a0=body.index('a.o.updateMatrixWorld(true);let min=Infinity,contacts=[];')
b0=body.index('return{name:a.name,mode:u>=.999?',a0)
body=body[:a0]+"let min=fightVisibleSurfaceMin(a);if(Number.isFinite(min))a.o.position.y+=.001-min;a.o.updateMatrixWorld(true);"+body[b0:]
# Actual boot contact classifier for footprint creation, preserve event source timing and floor.
exact('if(Math.abs(q.y-ground-.081)>.009)continue;', 'if(Math.abs(q.y-fightFootSupport(exitActors.indexOf(actor),[j===0?q.clone():actor.o.localToWorld(V(...a.legs[0].ankle)),j===1?q.clone():actor.o.localToWorld(V(...a.legs[1].ankle))],actor.o.rotation.y)[j].y)>.009)continue;') if False else None
# boot clearance based on actual surface: old ankle .081 predicate no longer a valid contact test.
exact('if(Math.abs(q.y-ground-.081)>.009)continue;', 'if(fightBootClearance(actor,j)>.009)continue;')
# Insert boot-clearance probe (relative to falling body, exact shoe points); footprint path is unchanged.
exact('function fightVisibleSurfaceMin(a){', '''function fightBootClearance(a,j){const shoe=a.legs[j].shoe,local=fightSoleVertices(shoe),g=terrainHeights.get(sceneA),p=V();shoe.updateWorldMatrix(true,false);let minimum=Infinity;for(let k=0;k<local.length;k+=3){p.set(local[k],local[k+1],local[k+2]).applyMatrix4(shoe.matrixWorld);minimum=Math.min(minimum,p.y-g(p.x,p.z));}return minimum;}
function fightVisibleSurfaceMin(a){''')
# contactHeight diagnostic reflects corrected actual ground minimum, not projected sphere legacy residual.
exact('contactHeight:min+a.o.position.y,','contactHeight:fightVisibleSurfaceMin(a),')
candidate=pre+body+post
assert candidate[:a]==s[:a] and candidate.endswith(post)
# Key arrays and path source byte identity.
for start,end in [('const fightMocap=','const fightPaths='),('const fightPaths=','const witnessCloth=')]:
 x=lambda t:t[t.index(start):t.index(end,t.index(start))]
 assert x(s)==x(candidate),(start,end)
assert sha256(candidate.encode()).hexdigest()=='75201c9f028f6898c5fab3466d2983cb4460a0b052950a9f2bc790df5ab9baee'
args.output.write_bytes(candidate.encode())
print(sha256(candidate.encode()).hexdigest(),len(candidate.encode()),'old',len(raw))
# Optional debug/test build is explicitly separate from candidate and never delivered.
if args.probe:
    needle='  return{root:S,sceneA,sceneB,car,proj,update,origin,diag,sceneryA,sceneryB,sourceSHA:"654d198d'
    assert candidate.count(needle)==1
    candidate=candidate.replace(needle,(here/'probe-fight.js').read_text()+'\n'+needle)
    needle2='mobile.cinemaState=a.state;mobile.episodeCounts'
    assert candidate.count(needle2)==1
    candidate=candidate.replace(needle2,'mobile.cinemaState=a.state;if(id===3)mobile.fightProbe=d.diag.fightGeometryAudit;mobile.episodeCounts')
    args.probe.write_text(candidate)
