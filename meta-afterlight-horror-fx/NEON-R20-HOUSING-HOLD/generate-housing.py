"""Original jagged casing plates, clipped by pinned Clipper2, anchored to old metal rail."""
from pathlib import Path
import argparse
import json,subprocess,math,random,hashlib
import numpy as np
args=argparse.ArgumentParser();args.add_argument('--plans',required=True);args.add_argument('--geometry',required=True);args.add_argument('--visibility',required=True);args.add_argument('--clipper',required=True);args.add_argument('--out',required=True);qargs=args.parse_args()
plans=json.load(open(qargs.plans)); gs={x['id']:x for x in json.load(open(qargs.geometry))}; vis={x['id']:x for x in json.load(open(qargs.visibility))['checks']}
def frame(p):
 s=gs[p['id']]['scale']; w=(.82 if p['vertical'] else p['count']*1.05)*s/2+.11; h=(p['count']*1.19 if p['vertical'] else 1.15)*s/2+.14
 n=np.array(p['zoneNormal']); r=np.cross([0,1,0],n); o=np.array(p['hit']['position'])+n*p['standoff']; tilt=-.13 if p['mode']==3 else .10 if p['mode']==7 else 0
 x=r*math.cos(tilt)+np.array([0,math.sin(tilt),0]);y=r*-math.sin(tilt)+np.array([0,math.cos(tilt),0])
 return w,h,o,x,y,n
# Two broken lower edge panels per eligible sign; keep old neon glyphs, frames and mounts exact.
# Rail y=-H, radius 0.0221m, z=0: intended joint with thin flange crossing rail only.
rows=[]; cases=[]; Q=100000
def path(a):return str(len(a))+' '+' '.join(str(round(v*Q)) for q in a for v in q)
for p in plans:
 if p['extent']<1.2 or p['mode'] in [2,4,8] or vis[p['id']]['groundPixels']<20:continue
 W,H,o,x,y,n=frame(p); rng=random.Random(12077+p['id']); recipe=p['id']%5; depth=min(.43,.64*H)
 for side in [-1,1]:
  a=(.16 if side==1 else -.91)*W;b=(.88 if side==1 else -.16)*W; L=b-a
  if L<.22:continue
  # rail overlap depth 10mm. Fracture silhouette distinct, deliberately missing center/right/left.
  bottom=-H-.009; top=-H+depth
  if recipe==0: shape=[(a,bottom),(b,bottom),(b,top-depth*.64),(b-L*.22,top-depth*.61),(b-L*.43,top),(a+L*.18,top-depth*.13),(a,top-depth*.32)]
  elif recipe==1:shape=[(a,bottom),(b,bottom),(b,top-depth*.29),(b-L*.24,top),(b-L*.38,top-depth*.54),(a+L*.2,top-depth*.27),(a,top)]
  elif recipe==2:shape=[(a,bottom),(b,bottom),(b,top-depth*.68),(b-L*.32,top-depth*.71),(b-L*.37,top-depth*.33),(a+L*.34,top-depth*.28),(a+L*.22,top),(a,top-depth*.14)]
  elif recipe==3:shape=[(a,bottom),(b,bottom),(b,top),(b-L*.24,top-depth*.24),(b-L*.52,top-depth*.67),(a+L*.34,top-depth*.34),(a,top-depth*.64)]
  else:shape=[(a,bottom),(b,bottom),(b,top-depth*.45),(b-L*.2,top-depth*.25),(b-L*.3,top-depth*.6),(b-L*.55,top),(a+L*.12,top-depth*.26),(a,top-depth*.16)]
  # Clip to irregular break boundaries; preserve anchored bottom, avoid outer corners and centre rail.
  cut=a+L*rng.uniform(.46,.58); seam=[(cut,bottom-.04),(cut+L*.09,bottom+depth*.25),(cut-L*.06,bottom+depth*.55),(cut+L*.10,top+.03)]
  for cell in [[(a-.05,bottom-.05),*seam,(a-.05,top+.08)], [*seam,(b+.05,top+.08),(b+.05,bottom-.05)]]:
   # native signed polygon accepts both winding (NonZero); inset gap 1.5mm preserves actual flange.
   cases.append(f'{len(shape)} {len(cell)} 150\n'+path(shape).split(' ',1)[1]+'\n'+path(cell).split(' ',1)[1])
   rows.append({'id':p['id'],'district':p['district'],'recipe':recipe,'side':side,'frame':[o.tolist(),x.tolist(),y.tolist(),n.tolist()],'W':W,'H':H,'source':gs[p['id']]['source']})
proc=subprocess.run([str(Path(qargs.clipper).resolve())],input=str(len(cases))+'\n'+'\n'.join(cases)+'\n',text=True,capture_output=True,check=True)
lines=iter(proc.stdout.splitlines());assert int(next(lines))==len(rows)
def decode(s):
 vals=list(map(int,s.split())); assert vals[0]*2==len(vals)-1;return np.array(vals[1:]).reshape(-1,2)/Q
pieces=[]
for row in rows:
 for _ in range(int(next(lines))):
  poly=decode(next(lines));tris=[decode(next(lines))for _ in range(int(next(lines)))]
  assert min(poly[:,1])<=-row['H']+.005 and len(poly)>=3
  # local ref coordinates with z thickness 18 mm, positive face remains slightly behind light tubes.
  verts=np.array([[a,b,z]for z in [-.009,.009]for a,b in poly]);D={tuple(p):i for i,p in enumerate(poly)};N=len(poly);faces=[]
  for t in tris:
   q=[D[tuple(p)]for p in t]
   if np.cross(poly[q[1]]-poly[q[0]],poly[q[2]]-poly[q[0]])<0:q.reverse()
   faces += [[q[2],q[1],q[0]],[q[0]+N,q[1]+N,q[2]+N]]
  for i in range(N):
   j=(i+1)%N;faces += [[i,j,j+N],[i,j+N,i+N]]
  o,x,y,n=np.array(row['frame']);world=verts@np.stack([x,y,n])+o
  pieces.append(row|{'localV':verts.tolist(),'V':world.tolist(),'F':faces,'poly':poly.tolist()})
try:next(lines);raise Exception('trailing')
except StopIteration:pass
json.dump(pieces,open(qargs.out,'w'),separators=(',',':'))
print(len(pieces),len({p['id']for p in pieces}),'proposed pieces',sum(len(p['F'])for p in pieces),'triangles')
