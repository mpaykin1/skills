"""Original irregular relief + enveloping botanical geometry; deterministic seed, structural clearance."""
from pathlib import Path
import math,random,json,sys,hashlib
import numpy as np
import os
P=Path(os.environ.get('FUSION_DIR','.')).resolve()
# Reuse exact accepted tube grammar with recording, not any external mesh.
src=(Path(__file__).parent/'canopy-path-records.py').read_text().split('# multiple spatial canopy depths')[0]
import os
os.environ['CANOPY_OUT']=str(P/'scratch');ns={'__name__':'canopy_tube_reuse'};exec(src,ns);ns['groups'].clear();ns['path_records'].clear()
from math import sin,cos,pi,sqrt,exp
def smooth(a,b,t):t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)
def roadx(y):return .45*sin(y*.13)+5.4*exp(-((y-24)/9)**2)-5.8*exp(-((y-44)/8)**2)+9.7*exp(-((y-66)/10)**2)
seed=int(sys.argv[1]) if len(sys.argv)>1 else 4512;out=Path(sys.argv[2]) if len(sys.argv)>2 else P/'environment-final';out.mkdir(parents=True,exist_ok=True)
layout=json.load(open(os.environ.get('FUSION_LAYOUT',str(P/'world-layout-final.json'))));r=random.Random(seed);phase=[r.random()*2*pi for _ in range(8)]
assets=layout['records'];boxes=[(a['name'],a['bounds'][0],a['bounds'][1]) for a in assets]
# Real tree trunk centers recovered from exact first source rings (not guessed).
source=json.load(open(P/'compact-paths/canopy-geometry.json'));treepads=[]
for i in range(12):
 g=next(x for x in source['groups'] if x['name']==f'Gnarled tree {i}');q=np.asarray(g['p'][:21*3]).reshape(21,3).mean(axis=0);dx,dy=layout['tree_offsets'][str(i)]
 treepads.append((float(q[0])*2.65+dx,float(q[1])*2.25+dy,float(q[2])*1.48))
# Varied erosion, hummocks, irregular hollows and rises, dark low root-soil.
bumps=[]
for i in range(42):
 x=r.uniform(-42,42);y=r.uniform(-16,78)
 if abs(x-roadx(y))<3.5:continue
 bumps.append([x,y,r.uniform(1.0,4.7),r.uniform(-1.0,1.65),r.uniform(.7,1.5)])
def terrain(x,y):
 z=.72*sin(.16*x+.19*y+phase[0])+.48*cos(.28*y-.09*x+phase[1])+.25*sin(.49*x+.38*y+phase[2])+.18*cos(.92*x-.57*y+phase[3])+.095*sin(1.73*x+1.34*y+phase[4])
 for cx,cy,sz,a,asp in bumps:
  d=((x-cx)/sz)**2+((y-cy)/(sz*asp))**2
  if d<12:z+=a*exp(-d)
 lane=.19*sin(y*.14+phase[5])+.09*cos(y*.38+phase[6]);d=abs(x-roadx(y));q=1-smooth(2.25,6.8,d);z=z*(1-q)+lane*q
 for x0,y0,z0 in treepads:
  d=math.hypot(x-x0,y-y0);w=1-smooth(1.25,3.0,d);z=z*(1-w)+(z0-.035)*w
 # Hard footprint/pad priority: no neighbouring taller/lower pad may blend into an occupied footprint.
 for _,lo,hi in boxes:
  dx=max(lo[0]-x,x-hi[0],0);dy=max(lo[1]-y,y-hi[1],0)
  if math.hypot(dx,dy)<=.55:return lo[2]+.04
 for _,lo,hi in boxes:
  dx=max(lo[0]-x,x-hi[0],0);dy=max(lo[1]-y,y-hi[1],0);d=math.hypot(dx,dy);w=1-smooth(.55,2.5,d);z=z*(1-w)+(lo[2]+.04)*w
 return z
# Jittered triangular terrain, no geometric checker pattern; smooth normals and continuous relief.
N=144;M=158;pts=[];inds=[]
for j in range(M+1):
 for i in range(N+1):
  x=-49+98*i/N;y=-25+110*j/M
  if 0<i<N and 0<j<M:x+=.14*sin(i*12.91+j*3.13+phase[0]);y+=.13*sin(j*8.21+i*2.57+phase[1])
  pts.extend([round(x,5),round(y,5),round(terrain(x,y),5)])
for j in range(M):
 for i in range(N):
  a=j*(N+1)+i;b=a+1;c=b+N+1;d=a+N+1;inds.extend([a,b,c,a,c,d] if sin(i*17.2+j*9.4+phase[4])>0 else [a,b,d,b,c,d])
terrain_data={'name':'Eroded living terrain','kind':'ground','p':pts,'i':inds}
# Conservative tube clearance: every straight segment is tested at <=0.18m, with radius and 0.10m margin around all actual asset bounding boxes.
def safe(ps,rs):
 for j in range(len(ps)-1):
  a=np.array(ps[j]);b=np.array(ps[j+1]);R=max(rs[j],rs[j+1])*1.28+.06
  # Exact segment vs inflated AABB analytic slab intersection; conservative bound for whole tube.
  delta=b-a
  for _,lo,hi in boxes:
   low=np.array(lo)-R;high=np.array(hi)+R;t0=0.;t1=1.;ok=True
   for k in range(3):
    if abs(delta[k])<1e-10:
     if a[k]<low[k] or a[k]>high[k]:ok=False;break
    else:
     u=(low[k]-a[k])/delta[k];v=(high[k]-a[k])/delta[k];t0=max(t0,min(u,v));t1=min(t1,max(u,v))
     if t0>t1:ok=False;break
   if ok:return False
 return True
new=ns['new'];path=ns['path'];stats={'seed':seed,'wood_paths':0,'hanging_roots':0,'rejected_unsafe':0,'site_count':len(assets),'terrain_vertices':len(pts)//3,'terrain_triangles':len(inds)//3,'variant_light':[[round(-19+r.uniform(-3,3),2),round(57+r.uniform(-5,5),2),15],[round(18+r.uniform(-3,3),2),round(54+r.uniform(-4,4),2),12]]}
def tube(g,ps,rs,n=8,rough=.14,descriptor=None):
 if not safe(ps,rs):stats['rejected_unsafe']+=1;return False
 ph=r.random()*2*pi;
 if descriptor is not None and descriptor[0]=="weavevine":descriptor=descriptor+[ph]
 path(g,ps,rs,n,ph,rough,descriptor);stats['wood_paths' if g['kind']=='wood' else 'hanging_roots']+=1;return True
def curve(a,b,bend,count=9):
 return [tuple(a[k]*(1-t)+b[k]*t+bend[k]*sin(pi*t) for k in range(3)) for t in [i/(count-1) for i in range(count)]]
def vine(g,q,L,side=0):
 L=max(.25,min(L,q[2]-(terrain(q[0],q[1])+.08)));bx=side*r.uniform(.12,.55)+r.uniform(-.13,.13);by=r.uniform(-.45,.45);ph=r.random()*6;r0=r.uniform(.008,.025)
 ps=[(q[0]+bx*t+.10*sin(t*7+ph)*t,q[1]+by*t+.08*cos(8*t+ph)*t,q[2]-L*t) for t in [i/9 for i in range(10)]]
 rs=[max(.0025,r0*(1-.82*i/9)) for i in range(10)]
 # generic record exact for variant vine form, first ring q follows parent anchor. Avoid fake decals.
 return tube(g,ps,rs,4,.03,["weavevine",q,L,bx,by,ph,r0])
def tendrils(g,h,ps,r0,side,per=5):
 # True attached children use parent centreline points. Side wall and roof protected by safe().
 for j in range(1,len(ps)-1,2):
  q=ps[j]
  # narrow lateral twig at real parent connection, never cross occupied boxes
  for _ in range(2):
   b=(q[0]+side*r.uniform(.24,1.2),q[1]+r.uniform(-1.6,1.6),q[2]+r.uniform(.35,1.45));z=curve(q,b,(side*.15,r.uniform(-.25,.25),.23),7)
   if tube(g,z,[max(.014,r0*.43*(1-.88*k/6)) for k in range(7)],7,.19):
    for v in range(per):
     t=r.random();a=tuple(z[-2][k]*(1-t)+z[-1][k]*t for k in range(3));vine(h,a,r.uniform(.8,3.9),side)
  for _ in range(per):
   t=r.random();a=tuple(ps[j][k]*(1-t)+ps[j+1][k]*t for k in range(3));vine(h,a,r.uniform(.65,3.6),side)
# House/Titan perimeter networks: visible front/doors left clear, sides and roof ringed by actual woody branches.
for a in assets:
 name=a['name'];lo,hi=a['bounds'];x0,y0,z0=lo;x1,y1,z1=hi;w=x1-x0;d=y1-y0;h=z1-z0;cx=(x0+x1)/2;cy=(y0+y1)/2
 g=new('Weaving branches '+name,'wood');v=new('Hanging veil '+name,'vine');is_titan='high' in name
 for side in [-1,1]:
  X=(x0 if side<0 else x1)+side*(.80 if not is_titan else 1.1)
  # Three real stems with irregular curved rising segments outside façade; front central aperture stays free.
  for k in range(3 if not is_titan else 4):
   y=y0+(y1-y0)*(.20+.22*k)+r.uniform(-.3,.3);Y=y+r.uniform(-1.2,1.2);z=terrain(X,y);zTop=z1+r.uniform(.65,1.35)
   # side only, monotonic outside; root starts connected to ground and top extends just above real roof
   ps=[(X+side*(.09+.24*sin(t*pi)+.18*sin(t*7+phase[0])),y+(Y-y)*t+.19*sin(t*5+phase[1]),z+(zTop-z)*t) for t in [j/13 for j in range(14)]]
   rr=(.16 if is_titan else .19)*r.uniform(.85,1.5);rs=[rr*(1-.80*t)**.7 for t in [j/13 for j in range(14)]]
   if tube(g,ps,rs,9,.17):
    tendrils(g,v,ps,rr,side,5 if not is_titan else 4)
    # turn around roof overhang, stay above maximum roof/titan height, then bend away.
    q=ps[-1];b=(cx-side*.1,Y+r.uniform(-.8,.8),z1+r.uniform(1.1,1.9));bb=curve(q,b,(side*.28,r.uniform(-.6,.6),.45),11)
    if tube(g,bb,[rr*.48*(1-.72*j/10) for j in range(11)],8,.17):
     for j in range(1,len(bb)-1):
      a0=bb[j];vine(v,a0,min(r.uniform(.28,.95),a0[2]-z1-.20),side)
 # rear envelope naturally intertwined, above roof only cylindrical geometry.
 back=y1+.88;left=x0-.8;right=x1+.8
 for k in range(3):
  z=z1+.6+k*.5;ps=curve((left,back,z),(right,back+.3,z+r.uniform(-.2,.2)),(0,r.uniform(.3,.85),r.uniform(.22,.75)),13);rr=r.uniform(.09,.22)
  if tube(g,ps,[rr*(1-.42*j/12) for j in range(13)],8,.19):
   for j in range(1,12):
    for m in range(3):vine(v,ps[j],r.uniform(.7,4.8),0)
# Cross-road wild arches only in unoccupied gaps. Design lower supports outside carriageway and branches high above it.
for k,y in enumerate([-4.8,7.0,16.0,31.7,51.4,75.6]):
 g=new(f'Living crossing {k}','wood');v=new(f'Crossing veil {k}','vine');x=roadx(y);lo=x-r.uniform(4.0,5.9);hi=x+r.uniform(4.2,6.3);z0=terrain(lo,y);z1=terrain(hi,y);h=r.uniform(8.0,12.3)
 ps=[(lo+(hi-lo)*t,y+.75*sin(t*4+phase[5]),z0*(1-t)+z1*t+h*sin(pi*t)**.62) for t in [j/20 for j in range(21)]]
 if tube(g,ps,[.25+.25*abs(2*j/20-1) for j in range(21)],11,.16):
  tendrils(g,v,ps,.23,1,4)
# Twisted terrain surface buttresses along both road shoulders, not crossing carriageway.
groundg=new('Ground root buttresses','wood')
for i in range(92):
 y=r.uniform(-13,74);side=r.choice([-1,1]);x=roadx(y)+side*r.uniform(3.5,8.0);b=(x+side*r.uniform(1.0,3.4),y+r.uniform(-2.1,2.1));ps=[]
 for j in range(9):
  t=j/8;xx=x*(1-t)+b[0]*t+.26*sin(t*7+phase[0]);yy=y*(1-t)+b[1]*t+.22*sin(t*5+phase[1]);ps.append((xx,yy,terrain(xx,yy)+.08+.26*sin(pi*t)))
 rr=r.uniform(.10,.28);tube(groundg,ps,[max(.015,rr*(1-.87*j/8)) for j in range(9)],8,.22)
groups=[g for g in ns['groups'] if g['p']];path_records={k:v for k,v in ns['path_records'].items() if v}
stat={'weave_groups':len(groups),'weave_triangles':sum(len(g['i'])//3 for g in groups),'weave_vertices':sum(len(g['p'])//3 for g in groups)};stats.update(stat);relief=np.array(pts)[2::3];stats.update(terrain_min=float(relief.min()),terrain_max=float(relief.max()),terrain_std=float(relief.std()))
# Exact pad terrain sample at footprint center.
stats['pad_max_error']=max(abs(terrain((a['bounds'][0][0]+a['bounds'][1][0])/2,(a['bounds'][0][1]+a['bounds'][1][1])/2)-(a['bounds'][0][2]+.04)) for a in assets)
data={'stats':stats,'seed':seed,'phase':phase,'bumps':bumps,'treepads':treepads,'terrain':terrain_data,'groups':groups,'path_records':path_records}
(out/'environment.json').write_text(json.dumps(data,separators=(',',':')));print(json.dumps(stats),flush=True)
