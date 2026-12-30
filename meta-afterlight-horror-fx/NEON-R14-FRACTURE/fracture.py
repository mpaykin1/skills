"""Source chart fractured cladding pattern: actual Clipper2 intersect, inset, CDT."""
import json,math,random,subprocess,hashlib
from pathlib import Path
A=json.load(open('anchors.json'));rng=random.Random(193804);cases=[];owners=[]
def halfplane(poly,a,b):
 # Retain points closer to seed a than b. Use integer robust clip/offset downstream.
 dx,dy=b[0]-a[0],b[1]-a[1];cx,cy=(a[0]+b[0])/2,(a[1]+b[1])/2
 val=lambda p:(p[0]-cx)*dx+(p[1]-cy)*dy
 out=[]
 if not poly:return out
 prev=poly[-1];dp=val(prev)
 for p in poly:
  d=val(p)
  if (d<=0)!=(dp<=0):
   t=dp/(dp-d);out.append([prev[0]+(p[0]-prev[0])*t,prev[1]+(p[1]-prev[1])*t])
  if d<=0:out.append(p)
  prev=p;dp=d
 return out
def chipped_edges(poly, family):
 out=[]
 for i,a in enumerate(poly):
  b=poly[(i+1)%len(poly)];aa=tuple(round(x,4)for x in a);bb=tuple(round(x,4)for x in b);out.append(aa);L=math.dist(aa,bb)
  if L<.16:continue
  A,B=sorted([aa,bb]);key=str((A,B,family)).encode();h=int.from_bytes(hashlib.sha256(key).digest()[:8],'little');rr=random.Random(h);dx,dy=B[0]-A[0],B[1]-A[1];normal=(-dy/L,dx/L);amp=min(.044,L*.095)*(1.4 if family==3 else 1.)
  pts=[]
  for t in [.24,.53,.77]:
   shift=rr.uniform(-amp,amp);pts.append(tuple(round(A[k]+(B[k]-A[k])*t+normal[k]*shift,4)for k in range(2)))
  out.extend(pts if aa==A else reversed(pts))
 return out
for a in A:
 W,H=a['width'],a['height'];f=a['family'];sx,sy=W/2,H/2
 # jagged torn envelope, all strictly inside certified chart. Concave notches deliberate.
 body=[[-sx*.91,-sy*.79],[-sx*.37,-sy*.96],[-sx*.07,-sy*.88],[sx*.43,-sy*.94],[sx*.93,-sy*.74],[sx*.87,-sy*.16],[sx*.98,sy*.40],[sx*.56,sy*.91],[sx*.15,sy*.77],[-sx*.28,sy*.98],[-sx*.95,sy*.72],[-sx*.81,sy*.24],[-sx*.96,-sy*.07]]
 body=[[x+rng.uniform(-W*.028,W*.028),y+rng.uniform(-H*.028,H*.028)]for x,y in body]
 nx,ny=[(3,3),(5,2),(2,5),(4,4)][f];seeds=[]
 for j in range(ny):
  for i in range(nx):
   seeds.append([W*((i+.5+rng.uniform(-.37,.37))/nx-.5),H*((j+.5+rng.uniform(-.37,.37))/ny-.5)])
 # Select different missing regions (corner, seam, mid-layer, impact center).
 if f==0:missing={0}
 elif f==1:missing={nx-1,2*nx-1}
 elif f==2:missing={nx*(ny-1)}
 else:missing={nx//2+(ny//2)*nx,nx//2+(ny//2-1)*nx}
 for i,p in enumerate(seeds):
  cell=[[-sx,-sy],[sx,-sy],[sx,sy],[-sx,sy]]
  for j,q in enumerate(seeds):
   if i!=j:cell=halfplane(cell,p,q)
  if len(cell)<3:continue
  gap=min(W,H)*rng.uniform(.005,.015)*(1.3 if f==3 else 1)*10000
  pts=lambda z:' '.join(str(round(v*10000))for q in z for v in q)
  if i in missing:
   # omitted face cells retained as geometric void recipe for actual ribs.
   a.setdefault('missing',[]).append({'id':i,'cell':cell,'seed':p});continue
  cell=chipped_edges(cell,f);cases.append(f"{len(body)} {len(cell)} {gap}\n{pts(body)}\n{pts(cell)}\n");owners.append((a['id'],i))
 a['boundary']=body;a['seeds']=seeds
payload=str(len(cases))+'\n'+''.join(cases);Path('clipper-input.txt').write_text(payload)
r=subprocess.run(['./clip-fracture'],input=payload,text=True,capture_output=True,check=True);Path('clipper-output.txt').write_text(r.stdout);t=iter(r.stdout.splitlines());assert int(next(t))==len(cases)
def path():
 v=list(map(int,next(t).split()));assert len(v)==1+v[0]*2
 return [[v[i]/10000,v[i+1]/10000]for i in range(1,len(v),2)]
for owner,i in owners:
 for j in range(int(next(t))):
  poly=path();tri=[path()for _ in range(int(next(t)))];assert all(len(x)==3 for x in tri)
  A[owner].setdefault('fragments',[]).append({'cell':i,'part':j,'poly':poly,'tri':tri})
Path('fracture-charts.json').write_text(json.dumps(A,indent=1));print('charts',len(A),'native cells',len(cases),'fragments',sum(len(a['fragments'])for a in A),'omitted',sum(len(a.get('missing',[]))for a in A))
