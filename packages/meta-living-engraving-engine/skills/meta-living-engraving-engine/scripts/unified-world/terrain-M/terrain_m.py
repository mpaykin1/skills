"""Original near-ground meso/micro relief; deterministic adaptive chunk geometry and shared rock instances."""
import math,random,json,sys,hashlib,os
from pathlib import Path
import numpy as np
P=Path(os.environ.get('FUSION_TERRAIN_DIR',Path(__file__).parent));B=P.parent
seed=int(sys.argv[1]) if len(sys.argv)>1 else 9041;out=P/f'seed-{seed}';out.mkdir(exist_ok=True);r=random.Random(seed)
layout=json.load(open(os.environ.get('FUSION_LAYOUT',str(B/'world-layout-overgrown.json'))));env=json.load(open(os.environ.get('FUSION_ENV',str(B/'environment-final/environment.json'))))
from math import sin,cos,pi,exp,sqrt
ph=env['phase'];oldbumps=env['bumps'];treepads=env['treepads'];boxes=[(a['name'],*a['bounds']) for a in layout['records']]
def smooth(a,b,t):t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)
def mix(a,b,t):return a*(1-t)+b*t
def roadx(y):return .45*sin(y*.13)+5.4*exp(-((y-24)/9)**2)-5.8*exp(-((y-44)/8)**2)+9.7*exp(-((y-66)/10)**2)
def oldterrain(x,y):
 z=.72*sin(.16*x+.19*y+ph[0])+.48*cos(.28*y-.09*x+ph[1])+.25*sin(.49*x+.38*y+ph[2])+.18*cos(.92*x-.57*y+ph[3])+.095*sin(1.73*x+1.34*y+ph[4])
 for cx,cy,sz,a,asp in oldbumps:
  d=((x-cx)/sz)**2+((y-cy)/(sz*asp))**2
  if d<12:z+=a*exp(-d)
 lane=.19*sin(y*.14+ph[5])+.09*cos(y*.38+ph[6]);d=abs(x-roadx(y));w=1-smooth(2.25,6.8,d);z=mix(z,lane,w)
 for x0,y0,z0 in treepads:
  w=1-smooth(1.25,3,math.hypot(x-x0,y-y0));z=mix(z,z0-.035,w)
 for _,lo,hi in boxes:
  d=math.hypot(max(lo[0]-x,x-hi[0],0),max(lo[1]-y,y-hi[1],0))
  if d<=.55:return lo[2]+.04
 for _,lo,hi in boxes:
  d=math.hypot(max(lo[0]-x,x-hi[0],0),max(lo[1]-y,y-hi[1],0));z=mix(z,lo[2]+.04,1-smooth(.55,2.5,d))
 return z
# exact ground-attached parent nodes: preserve their previous contact height, not floating trunks.
anchors=[]
for name,recs in env['path_records'].items():
 if not ('Weaving branches' in name or 'Living crossing' in name or 'Ground root' in name):continue
 for rec in recs:
  if rec[0]!='generic':continue
  ps=rec[1];q=ps[0]
  if abs(q[2]-oldterrain(q[0],q[1]))<.20:anchors.append([round(q[0],5),round(q[1],5),.42])
# preserve enough of existing root buttress points along ground-level paths
for name,recs in env['path_records'].items():
 if name!='Ground root buttresses':continue
 for rec in recs:
  if rec[0]=='generic':
   for q in rec[1][::3]:anchors.append([round(q[0],5),round(q[1],5),.30])
# coordinate-hashed value noise, same integer hash in JS, no periodic grid pattern.
def hash2(i,j,k):
 x=((i*374761393+j*668265263+k*2246822519)&0xffffffff);x=((x^(x>>13))*1274126177)&0xffffffff;return ((x^(x>>16))&0xffffffff)/4294967295
def noise(x,y,k):
 i=math.floor(x);j=math.floor(y);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
 return mix(mix(hash2(i,j,k),hash2(i+1,j,k),u),mix(hash2(i,j+1,k),hash2(i+1,j+1,k),u),v)
def box_dist(x,y):
 return min(math.hypot(max(lo[0]-x,x-hi[0],0),max(lo[1]-y,y-hi[1],0)) for _,lo,hi in boxes)
# Mesoscale shelves and eroded mounds explicitly concentrated around road shoulders/front.
shelves=[]
for j in range(48):
 y=r.uniform(-17,73);side=r.choice([-1,1]);x=roadx(y)+side*r.uniform(2.8,7.5)
 if box_dist(x,y)<1.25:continue
 shelves.append([round(x,5),round(y,5),r.uniform(.60,2.2),r.uniform(.45,1.15),r.uniform(-.58,1.0),r.uniform(0,2*pi)])
# cluster pockets under foot and side frames, not inside the central traversable path
for j in range(22):
 y=r.uniform(-12,24);side=r.choice([-1,1]);x=roadx(y)+side*r.uniform(2.5,5.0)
 if box_dist(x,y)>.90:shelves.append([x,y,r.uniform(.5,1.5),r.uniform(.4,1),r.uniform(.25,.85),r.uniform(0,2*pi)])
def terrain(x,y):
 b=oldterrain(x,y);d=box_dist(x,y)
 if d<=.55:return b
 u=x-roadx(y);shoulder=smooth(1.65,3.35,abs(u));k=seed
 meso=.52*(noise(.52*x,.48*y,k)-.5)*2+.25*(noise(1.25*x+.8,1.10*y-.4,k+7)-.5)*2+.11*(noise(3.3*x,3.5*y,k+17)-.5)*2
 # nonperiodic eroded shelves, elongated mud gullies/root-ridge forms, not a sinusoidal ribbon.
 for cx,cy,sx,sy,h,a in shelves:
  dx=x-cx;dy=y-cy;u1=(dx*cos(a)+dy*sin(a))/sx;v1=(-dx*sin(a)+dy*cos(a))/sy;dd=u1*u1+v1*v1
  if dd<9:meso+=h*exp(-dd)*(0.80+.2*noise(x*2.8+2,y*2.8,k+33))
 small=.16*(noise(x*1.18,y*1.2,k+11)-.5)*2+.07*(noise(x*4.8,y*4.8,k+25)-.5)*2
 # two naturally wandering irregular shallow ruts, not parallel repeated shader stripes.
 off=.24*(noise(y*.32,0,k+8)-.5)*2;rw=.35+.15*noise(y*.28,4,k+9);rut=-.12*exp(-((u-1.0-off)/rw)**2)-.09*exp(-((u+1.06+.5*off)/(.8*rw))**2)
 delta=mix(small+rut,meso,shoulder)
 protect=smooth(.55,1.85,d)
 for x0,y0,_ in treepads:protect=min(protect,smooth(1.1,2.65,math.hypot(x-x0,y-y0)))
 for ax,ay,ar in anchors:
  if abs(x-ax)>ar+.65 or abs(y-ay)>ar+.65:continue
  protect=min(protect,smooth(ar,ar+.65,math.hypot(x-ax,y-ay)))
 return b+delta*protect
# Shared rock prototypes, shape irregular in all axes; zero image assets.
rock_shapes=[]
for j in range(10):
 n=9+j%3;rings=5+j%2;phase=r.random()*2*pi;shape={'n':n,'rings':rings,'phase':phase,'profile':r.uniform(.78,1.35),'rough':r.uniform(.12,.28)}
 rock_shapes.append(shape)
rocks=[]
for j in range(106):
 y=r.uniform(-15,75);side=r.choice([-1,1]);cx=roadx(y)+side*r.uniform(2.65,6.2);cy=y
 if box_dist(cx,cy)<1.10:continue
 for k in range(r.randint(2,5)):
  x=cx+r.uniform(-.85,.85);yy=cy+r.uniform(-.9,.9);d=box_dist(x,yy);sx=r.uniform(.13,.62)*(1.35 if y<15 else 1.0);sy=sx*r.uniform(.65,1.3);sz=sx*r.uniform(.34,.75)
  if abs(x-roadx(yy))<2.05+sx or d<max(sx,sy)+.3:continue
  if any(math.hypot(x-ax,yy-ay)<ar+.15 for ax,ay,ar in anchors):continue
  z=terrain(x,yy)+sz*.28;rocks.append({'shape':r.randrange(10),'p':[x,yy,z],'scale':[sx,sy,sz],'angle':r.random()*2*pi})
# real loose leaf/pebbly litter near shoulders, lightweight shared instances, safe away from solids and lane center.
litter=[]
for j in range(530):
 y=r.uniform(-14,34);side=r.choice([-1,1]);x=roadx(y)+side*r.uniform(1.9,5.2)
 if box_dist(x,y)<.25:continue
 sz=r.uniform(.028,.075);litter.append({'p':[x,y,terrain(x,y)+.018],'angle':r.random()*2*pi,'scale':sz,'tone':r.randrange(3)})
# Mesh topology: dense identical borders on all chunks, continuous fan stitches to low interior.
N=36;S=3;NX=8;NY=9;X0=-49.;Y0=-25.;SX=98/NX;SY=110/NY
def high_index():
 o=[]
 for y in range(N):
  for x in range(N):
   a=y*(N+1)+x;b=a+1;c=b+N+1;d=a+N+1;o.extend([a,b,c,a,c,d])
 return o
def low_index():
 o=[];idx=lambda a,b:b*(N+1)+a
 for y in range(S,N-S,S):
  for x in range(S,N-S,S):
   a=idx(x,y);b=idx(x+S,y);c=idx(x+S,y+S);d=idx(x,y+S);o.extend([a,b,c,a,c,d])
 def rot(x,y,k):
  return [(x,y),(N-y,x),(N-x,N-y),(y,N-x)][k]
 def tri(a,b,c,k):
  q=[rot(*v,k) for v in [a,b,c]];o.extend(idx(*v) for v in q)
 for k in range(4):
  for x in range(S,N-S,S):
   for j in range(S):tri((x+j,0),(x+j+1,0),(x+S,S),k)
   tri((x,0),(x+S,S),(x,S),k)
  # corner L perimeter to inner corner, no T-junction.
  for j in range(S):tri((j,0),(j+1,0),(S,S),k)
  for j in range(S-1,-1,-1):tri((0,j+1),(0,j),(S,S),k)
 return o
def edge_audit(idx):
 z=np.asarray(idx,np.int64).reshape(-1,3);x=z%(N+1);y=z//(N+1);area=(x[:,1]-x[:,0])*(y[:,2]-y[:,0])-(y[:,1]-y[:,0])*(x[:,2]-x[:,0]);assert (area>0).all() and area.sum()==2*N*N,(area.min(),area.sum())
 edges=np.sort(np.concatenate([z[:,[0,1]],z[:,[1,2]],z[:,[2,0]]]),axis=1);q,n=np.unique(edges,axis=0,return_counts=True);bd=q[n==1];assert len(bd)==4*N and np.max(n)<=2
 assert all(((a%(N+1) in [0,N] and b%(N+1) in [0,N]) or (a//(N+1) in [0,N] and b//(N+1) in [0,N])) for a,b in bd)
 return bd.tolist()
high=high_index();low=low_index();assert edge_audit(high)==edge_audit(low)
# Source high terrain heights in exact shared grid. Every chunk boundary is the identical global point.
H=[];samples=[]
for gy in range(NY*N+1):
 y=Y0+gy*SY/N
 for gx in range(NX*N+1):
  x=X0+gx*SX/N;H.append(round(terrain(x,y),5))
for y in np.linspace(-15,70,260):
 x=roadx(y);samples.append((y,terrain(x,y)))
slopes=[abs(samples[i+1][1]-samples[i][1])/(samples[i+1][0]-samples[i][0]) for i in range(len(samples)-1)]
paderr=max(abs(terrain((lo[0]+hi[0])/2,(lo[1]+hi[1])/2)-(lo[2]+.04)) for _,lo,hi in boxes)
stats={'seed':seed,'chunks':NX*NY,'high_triangles':len(high)//3*NX*NY,'low_triangles':len(low)//3*NX*NY,'shared_border_segments_per_chunk':4*N,'height_min':float(min(H)),'height_max':float(max(H)),'height_std':float(np.std(H)),'rock_shapes':len(rock_shapes),'rocks':len(rocks),'litter':len(litter),'shelves':len(shelves),'preserved_anchors':len(anchors),'road_max_slope_deg':math.degrees(math.atan(max(slopes))),'pad_center_error':paderr}
data={'seed':seed,'phase':ph,'oldbumps':oldbumps,'treepads':treepads,'boxes':boxes,'anchors':anchors,'shelves':shelves,'rock_shapes':rock_shapes,'rocks':rocks,'litter':litter,'grid':{'N':N,'S':S,'NX':NX,'NY':NY,'X0':X0,'Y0':Y0,'SX':SX,'SY':SY},'high_index':high,'low_index':low,'height_samples':H,'stats':stats}
(out/'terrain-config.json').write_text(json.dumps(data,separators=(',',':')));print(json.dumps(stats),flush=True)
