"""Original NPC-02: four-step facing transition, offline hybrid poses."""
import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent; A=P.parent/'turn-assets';A.mkdir(exist_ok=True); C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);pack_src=(P/'extend14.py').read_text();exec(pack_src[pack_src.index('def pack('):pack_src.index('pairs={}')]);src=(P/'motion15.py').read_text();exec(src[src.index('def boot('):src.index('def human15(')])
# Match the existing +/-1.26-radian mirrored gait views.
TURN=-2.52; COUNT=24; FPS=20

def rot(a):
 c,s=math.cos(a),math.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def ease(u):return u*u*(3-2*u)
def foot(u,side):
 intervals=[(.025,.235,0,.5),(.525,.735,.5,1)] if side==-1 else [(.275,.485,0,.5),(.775,.975,.5,1)]
 p=np.array([side*.108,.066,side*.032]);k=0.;lift=0.;swinging=False
 for lo,hi,a,b in intervals:
  if u>=hi:k=b
  elif u>lo:
   w=(u-lo)/(hi-lo);k=a+(b-a)*ease(w);lift=.075*math.sin(math.pi*w)**2;swinging=True;break
  else:break
 yaw=TURN*k;v=rot(yaw)@p;v[1]+=lift;return v,yaw,lift,not swinging
ps=(P/'refine12.py').read_text();ps=ps[ps.index('def person('):ps.index('src=ext')]
ps=ps.replace('def person(','def person22(').replace("m=M('NPC-02');a=", "m=M('NPC-02');m.contacts=[];a=")
ps=ps.replace('dy=hip-.79', '''
 yaw=TURN*ease(phase)
 targets={s:foot(phase,s) for s in (-1,1)}
 hip=.775+.015*math.sin(math.tau*phase*2)**2
 for s in (-1,1):
  v=rot(-yaw)@targets[s][0];horiz=np.linalg.norm(v[[0,2]]-np.array([s*.10,0]))
  hip=min(hip,v[1]+math.sqrt(max(.001,(.395+.410-.006)**2-horiz*horiz)))
 dy=hip-.79''')
a=ps.index('  u=(phase+');b=ps.index('vec=ank-h;',a)
ps=ps[:a]+'''  world,footYaw,lift,planted=targets[s];ank=rot(-yaw)@world;h=np.array([s*.10,hip,0.]);'''+ps[b:]
a=ps.index('  az=ank[2];');b=ps.index('  sh=np.array',a)
ps=ps[:a]+'''  start=len(m.d);boot(m,ank,s,lift)
  r=rot(footYaw-yaw)
  for i in range(start,len(m.d)):
   a0,b0,c0,color=m.d[i];m.d[i]=tuple(ank+r@(np.asarray(v)-ank) for v in (a0,b0,c0))+(color,)
  vertices=np.array([v for tri in m.d[start:] for v in tri[:3]])
  actual=rot(yaw)@ank;sole=float(vertices[:,1].min())
  m.contacts.append(dict(side=s,stance=bool(planted),ankle=actual.tolist(),target=world.tolist(),sole_y=sole,foot_yaw=footYaw,reach_error=float(np.linalg.norm(actual-world))))
'''+ps[b:]
ps=ps.replace(' return m','''
 r=rot(yaw)
 for part in ('b','d'):
  setattr(m,part,[tuple(r@np.asarray(v) for v in tri[:3])+(tri[3],) for tri in getattr(m,part)])
 m.layers=[(lo,hi,[(float(v[0]),float(v[2])) for v in (r@np.array([x,0,z]) for x,z in poly)]) for lo,hi,poly in m.layers]
 return m''')
exec(ps)
ms=[person22(i/(COUNT-1)) for i in range(COUNT)]
verts=np.asarray([v for m in ms for tri in m.b+m.d for v in tri[:3]]);mn=verts.min(0)-.012;mx=verts.max(0)+.012
N=48;S=96;step=(mx[1]-mn[1])/N;ys=mn[1]+(np.arange(N)+.5)*step
ims=[];origins=[];poses=[]
for i,m in enumerate(ms):
 slab=M('NPC-02');sheet=Image.new('RGBA',(S*8,S*6))
 for j,y in enumerate(ys):
  im=Image.new('RGBA',(S,S));dr=ImageDraw.Draw(im)
  for lo,hi,poly in m.layers:
   if lo<=y<hi:
    dr.polygon([((x-mn[0])/(mx[0]-mn[0])*(S-1),(z-mn[2])/(mx[2]-mn[2])*(S-1)) for x,z in poly],fill=tuple(col(.44).astype(int))+(255,));slab.prism(poly,y-step/2,y+step/2,.44)
  sheet.paste(im,(j%8*S,j//8*S))
 sheet.save(A/f'{i:02d}_stack.png',compress_level=3);m.slice_mesh=slab.b;im,o,_=render(m,angle=-1.26,elev=.08,scale=92);ims.append(im);origins.append(o);m.glb(m.d,A/f'{i:02d}_detail.glb');m.glb(m.b+m.d,A/f'{i:02d}_full.glb');poses.append(m.contacts)
 if i%8==7:print('turn22',i+1,flush=True)
r=pack(ims,origins,92);r.update(fps=FPS,loop=False)
for i,p in enumerate(r['pages']):(A/f'atlas-{i}.webp').write_bytes(base64.b64decode(p.split(',')[1]))
(A/'clip.json').write_text(json.dumps(r,separators=(',',':')))
meta={'n':COUNT,'fps':FPS,'visual_yaw_rad':TURN,'poses':poses,'body_grid':{'bounds':[mn.tolist(),mx.tolist()],'centers':ys.tolist(),'grid':[S,S],'slice_count':N}}
(A/'contacts.json').write_text(json.dumps(meta,indent=2))
print('max reach error',max(p['reach_error'] for pose in poses for p in pose), 'max stance sole error',max(abs(p['sole_y']) for pose in poses for p in pose if p['stance']),flush=True)
