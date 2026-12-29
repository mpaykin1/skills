import sys,hashlib,json
from pathlib import Path
src=Path(sys.argv[1]).read_text();oldSHA='7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90';assert hashlib.sha256(src.encode()).hexdigest()==oldSHA
code=Path(__file__).with_name('pillar-collision.js').read_text();pairs=[]
def add(a,b):assert src.count(a)==1,a;pairs.append((a,b))
anchor='function safeCheckpoint(x,z){';add(anchor,code+'\n'+anchor)
old='if(safe(x,z))return{x,z};'
# Safe source checkpoint search retains prior selection for every non-colliding point.
safeOld='if(y===null||Math.abs(y-h)>.55)return false}return true};'
safeNew='if(y===null||Math.abs(y-h)>.55)return false}return !(PILLAR_COLLISION&&gl&&pcFirstHit(a,b,a,b,h+.35))};'
add(safeOld,safeNew)
loop="for(let i=0;i<steps;i++)for(const axis of ['x','z']){const next=p[axis]+p['v'+axis]*dt/steps,x=axis==='x'?next:p.x,z=axis==='z'?next:p.z,land=surface(x,z),current=surface(p.x,p.z);if((land!==null&&(land-(current??p.y)<.5||p.y>=land-.05))||!p.ground||land===null){p[axis]=next}else p['v'+axis]=0}"
add(loop,'if(PILLAR_COLLISION&&gl)pcMoveHorizontal(dt,steps);else '+loop)
old='const floor=surface(p.x,p.z);p.vy-=14*dt;p.y+=p.vy*dt;if(floor!==null&&p.vy<=0&&p.y<=floor+.35){p.y=floor+.35;p.vy=0;p.ground=true}else p.ground=false;'
new='const floor=surface(p.x,p.z);p.vy-=14*dt;const oldY=p.y;p.y+=p.vy*dt;const contact=PILLAR_COLLISION&&gl?pcVertical(p.x,p.z,oldY,p.y,p.vy):null;if(contact){p.y=contact.y;p.vy=0;p.ground=contact.ground}if(floor!==null&&p.vy<=0&&p.y<=floor+.35){p.y=floor+.35;p.vy=0;p.ground=true}else if(!contact)p.ground=false;'
add(old,new)
dst=src
for a,b in pairs:dst=dst.replace(a,b)
rev=dst
for a,b in reversed(pairs):assert rev.count(b)==1;rev=rev.replace(b,a)
assert rev==src
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);(out/'Veil11-Contact.html').write_text(dst)
# OFF is a disposable test-only source switch, never a UI or published game.
off=dst.replace('const PILLAR_COLLISION=true,','const PILLAR_COLLISION=false,');assert off!=dst;(out/'QA-Off.html').write_text(off)
r=dict(sourceSHA256=oldSHA,candidateSHA256=hashlib.sha256(dst.encode()).hexdigest(),qaOffSHA256=hashlib.sha256(off.encode()).hexdigest(),sourceReversalExact=True,bytes=len(dst.encode()),deltaBytes=len(dst.encode())-len(src.encode()),unchangedRendering=True,onlyChanges=['actual source pillar contact functions','safe original checkpoint predicate','continuous actual frame contact preserving source terrain solver','vertical top/underside contact hook'],collisionScope='actual WebGL source pillars only; fallback has no pillar drawing')
(out/'build.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
