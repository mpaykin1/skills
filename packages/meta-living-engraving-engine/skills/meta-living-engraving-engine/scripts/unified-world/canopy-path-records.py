"""Original procedural root canopy. Deterministic bundled tube mesh geometry, no external assets."""
import math, random, json, os, hashlib, time
from math import sin,cos,pi,sqrt
from pathlib import Path
OUT=Path(os.environ.get('CANOPY_OUT','/kaggle/working'));OUT.mkdir(parents=True,exist_ok=True)
seed=int(os.environ.get('CANOPY_SEED','87317'));rng=random.Random(seed)
def mix(a,b,t):return tuple(a[i]*(1-t)+b[i]*t for i in range(3))
def add(a,b):return tuple(a[i]+b[i] for i in range(3))
def sub(a,b):return tuple(a[i]-b[i] for i in range(3))
def scl(a,s):return tuple(v*s for v in a)
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def unit(a):
 l=sqrt(dot(a,a));return scl(a,1/max(l,1e-8))
groups=[]; anchors=[]; path_records={}; stats={'trees':0,'branches':0,'filaments':0,'ground_roots':0,'seed':seed}
def new(name,kind):
 g={'name':name,'kind':kind,'p':[],'i':[]};groups.append(g);return g
def path(g,points,rs,n=7,phase=0,rough=.08,descriptor=None):
 path_records.setdefault(g["name"],[]).append(descriptor if descriptor is not None else ["generic",points,rs,n,phase,rough])
 p=g['p'];ind=g['i'];base=len(p)//3
 for j,(q,r) in enumerate(zip(points,rs)):
  t=unit(sub(points[min(len(points)-1,j+1)],points[max(0,j-1)]))
  axis=unit(cross(t,(0,1,0) if abs(t[1])<.94 else (1,0,0)));b=cross(t,axis)
  for k in range(n):
   theta=k*2*pi/n;rr=r*(1+rough*(sin(theta*3+phase+j*.88)+.45*cos(theta*5-j*.63)))
   a=add(q,add(scl(axis,rr*cos(theta)),scl(b,rr*sin(theta))));p.extend(round(x,5) for x in a)
 for j in range(len(points)-1):
  for k in range(n):
   a=base+j*n+k;b=base+j*n+(k+1)%n;c=b+n;d=a+n;ind.extend([a,b,c,a,c,d])
 # caps (flat genuine closed)
 for k in range(1,n-1):
  ind.extend([base,base+k+1,base+k]);q=base+(len(points)-1)*n;ind.extend([q,q+k,q+k+1])
def curved(a,b,bend,k=9):
 return [add(mix(a,b,t),scl(bend,sin(pi*t))) for t in [i/(k-1) for i in range(k)]]
def branch(g,hanger,a,b,r,level,depth,phase):
 stats['branches']+=1
 bend=(rng.uniform(-.85,.85),rng.uniform(-.85,.85),rng.uniform(.15,1.1))
 pts=curved(a,b,bend,10 if level else 6)
 path(g,pts,[r*(1-.88*i/(len(pts)-1))**.83 for i in range(len(pts))],11 if r>.18 else 7,phase,.13,["branch",a,b,bend,len(pts),r,11 if r>.18 else 7,phase])
 if level:
  for j in range(rng.randint(2,4)):
   t=rng.uniform(.42,.95);q=pts[min(len(pts)-1,int(t*(len(pts)-1)))]
   length=rng.uniform(.75,2.8)*(1.15 if level>1 else .8)
   direction=unit((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-.10,.65)))
   branch(g,hanger,q,add(q,scl(direction,length)),r*rng.uniform(.28,.49),level-1,depth+1,phase+j)
 # hanging fibrous roots, genuine volume
 count=rng.randint(10,15) if depth==0 else (rng.randint(3,7) if level==0 else 4)
 for j in range(count):
  q=mix(pts[-2],pts[-1],rng.random());_jitter=(rng.uniform(-.10,.1),rng.uniform(-.12,.12))
  length=min(q[2]-.20,rng.uniform(.7,3.7)*(1.1 if depth<2 else .75))
  if length<.25:continue
  r0=rng.uniform(.009,.026)*(1 if depth<2 else .78); bx=rng.uniform(-.4,.4);by=rng.uniform(-.37,.37);ph=rng.random()*6
  ps=[(q[0]+bx*t+.095*sin(t*7+ph)*t,q[1]+by*t+.065*cos(8*t+ph)*t,q[2]-length*t) for t in [i/9 for i in range(10)]]
  anchors.append({'group':hanger['name'],'vertex':len(hanger['p'])//3,'q':q,'segment':[pts[-2],pts[-1]]});path(hanger,ps,[max(.0025,r0*(1-.82*i/9)) for i in range(10)],4,ph,.03,["vine",q,length,bx,by,ph,r0]);stats['filaments']+=1
def tree(x,y,h,rad,side,index):
 g=new(f'Gnarled tree {index}','wood'); hg=new(f'Aerial roots {index}','vine');stats['trees']+=1
 ph=rng.random()*2*pi; q=(x,y,.0); inner=-side
 pts=[]
 for j in range(15):
  t=j/14;pts.append((x+inner*(1.1*t**1.6)+.52*sin(t*5+ph)*t,y+.48*sin(t*5.2+ph)*t,h*t))
 path(g,pts,[rad*(1-.81*i/14)**.8 for i in range(15)],21,ph,.21)
 # buttress roots and ribs
 for k in range(6):
  a=k*pi/3+ph;stretch=rng.uniform(1.6,3.2); b=(x+cos(a)*stretch,y+sin(a)*stretch,.10);p=curved(pts[2],b,(.04*cos(a),.04*sin(a),.4),9)
  path(g,p,[rad*.57*(1-.94*j/8) for j in range(9)],8,ph+k,.13);stats['ground_roots']+=1
 for k in range(5):
  a=k*2*pi/5+ph; p=[(p[0]+cos(a+j*.22)*rad*(.74-j*.029),p[1]+sin(a+j*.22)*rad*(.74-j*.029),p[2]) for j,p in enumerate(pts)]
  path(g,p,[rad*.25*(1-.85*j/14) for j in range(15)],7,ph+k,.22)
 # large arched structure; branching starts at true trunk rings
 for k in range(7):
  j=rng.randrange(8,14);a=pts[j];target=(x+inner*rng.uniform(3.2,7.2),y+rng.uniform(-2.7,3),h*rng.uniform(.70,1.03))
  if k>=4:target=(x+rng.uniform(-4.0,4),y+rng.uniform(-3.7,3.7),h*rng.uniform(.74,1.13))
  branch(g,hg,a,target,rad*rng.uniform(.34,.58),2,0,ph+k)
# multiple spatial canopy depths, no center obstruction
positions=[(-4.8,1,8.5,1.08,-1),(4.9,4.1,8.0,1.05,1),(-5.3,9.2,9.0,.91,-1),(5.7,12.5,8.9,.84,1),(-4.7,18.8,8.5,.78,-1),(5.2,21,9.4,.77,1),(-8.5,6,9.0,.65,-1),(8.9,8.3,8.3,.72,1),(-9,18,10,.6,-1),(9.5,19,9.8,.68,1),(-4.9,-5,8.8,.85,-1),(5.1,-6,8.7,.76,1)]
for i,(x,y,h,r,s) in enumerate(positions):tree(x+rng.uniform(-.3,.3),y+rng.uniform(-.4,.4),h*rng.uniform(.9,1.12),r,s,i)
# irregular floor
ground=new('Undulating forest floor','ground');N=70
for j in range(N+1):
 for i in range(N+1):
  x=-16+i*32/N;y=-13+j*43/N;z=.095*sin(x*.64+y*.48)+.12*cos(y*.75)+.065*sin(x*1.65-y*.9)
  ground['p'].extend([round(x,5),round(y,5),round(z,5)])
for j in range(N):
 for i in range(N):
  a=j*(N+1)+i;b=a+1;c=b+N+1;d=a+N+1;ground['i'].extend([a,b,c,a,c,d])
stats.update(vertices=sum(len(g['p'])//3 for g in groups),triangles=sum(len(g['i'])//3 for g in groups),groups=len(groups))
record={'stats':stats,'groups':groups,'anchors':anchors,'lighting':{'fog_density':.043,'fog_anisotropy':.32,'colors':[[.45,.31,1],[.29,.15,1],[.74,.67,1]],'lights':[[-4.2,25,5,4200,6],[4.9,23,5,5000,6],[1.8,30,9,2600,8],[-2,7,9,300,4]],'cameras':[[.0,-8.5,1.75],[.8,-5,1.65],[-.65,-1,1.85]],'targets':[[.1,12,5.2],[.0,14,5.9],[.3,17,5.5]]}}
with open(OUT/'canopy-geometry.json','w') as f:json.dump(record,f,separators=(',',':'))
print('GEOMETRY',stats,flush=True)

(OUT/"canopy-paths.json").write_text(json.dumps(path_records,separators=(",",":")))
