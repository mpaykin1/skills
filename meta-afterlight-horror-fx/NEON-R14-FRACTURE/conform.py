"""Create closed fractured source-surface cladding slabs, native BVH clearance."""
from pathlib import Path
import json,math,numpy as np,time,random,struct,hashlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
# Exact protected source and ray function from candidate chart audit.
exec(Path('anchors.py').read_text().split('out=[];rng=')[0])
charts=json.load(open('fracture-charts.json'));rng=random.Random(188041)
# Original GLB UV/index/image bytes decoded by the same actual Meshopt library.
layout=json.load(open(P.parent/'time-bridge-r1/r4-source/r4/world-manifest.json'))['layout'];sourceUV={};RGB={};sourceVertices={};sourceIndices={}
for asset in ['city','factory']:
 sourceUV[asset]=np.fromfile('source-materials/'+asset+'.uv','<f4').reshape(-1,2)
 size=json.load(open('source-materials/'+asset+'.size'));RGB[asset]=np.fromfile('source-materials/'+asset+'.rgb','u1').reshape(size[1],size[0],3)
for i in range(8):
 asset=layout[i]['asset'];sourceVertices[i]=np.fromfile(B/'source-world'/f'{i}.p','<f4').reshape(-1,3)
 sourceIndices[i]=np.fromfile(B/'source-world'/f'{i}.i','<u4').reshape(-1,3)
 assert sourceIndices[i].tobytes()==Path('source-materials/'+asset+'.idx').read_bytes() and len(sourceVertices[i])==len(sourceUV[asset])
def source_rgb(district,f,point):
 I=sourceIndices[district][f];a,b,c=sourceVertices[district][I].astype(float);v0=b-a;v1=c-a;v2=point-a;u=np.array([[v0@v0,v0@v1],[v0@v1,v1@v1]]);v=np.array([v2@v0,v2@v1]);w=np.linalg.solve(u,v);weights=np.array([1-w.sum(),*w])
 if np.min(weights)<-.003 or np.max(weights)>1.003:raise ValueError('source texture barycentric outside triangle')
 asset=layout[district]['asset'];xy=weights@sourceUV[asset][I];img=RGB[asset];H,W=img.shape[:2];x=(xy[0]%1)*W-.5;y=(xy[1]%1)*H-.5;i,j=math.floor(x),math.floor(y);a=x-i;b=y-j
 return ((1-a)*(1-b)*img[j%H,i%W]+a*(1-b)*img[j%H,(i+1)%W]+(1-a)*b*img[(j+1)%H,i%W]+a*b*img[(j+1)%H,(i+1)%W])/255.

buffers=[];panels=[];proof=[];offset=0;raw=bytearray()
# Additional protected foliage/rubble AABB: never alter prior assets.
for t in json.load(open(P.parent/'neon-city-r12-trees/placements.json'))['plants']:
 y=t.get('y',0);R=t['radius'];h=t.get('height',8);occupied.append(('*',np.array([t['x']-R,y-.05,t['z']-R]),np.array([t['x']+R,y+h,t['z']+R]),'tree'))
for t in json.load(open(P.parent/'neon-city-r13-rubble/placements.json'))['groups']:
 y=t['y'];R=t['radius'];h=t['height'];occupied.append(('*',np.array([t['x']-R,y-.05,t['z']-R]),np.array([t['x']+R,y+h,t['z']+R]),'rubble'))
def linspace2(a,b,t):return tuple(round(a[i]*(1-t)+b[i]*t,7)for i in range(2))
def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def subtri(t):
 a,b,c=t;ab=linspace2(a,b,.5);bc=linspace2(b,c,.5);ca=linspace2(c,a,.5)
 return [(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)]
def pt_inside(poly,p):
 x,y=p;v=False
 for i,a in enumerate(poly):
  b=poly[(i+1)%len(poly)]
  if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:v=not v
 return v
def encode_tri(t,col,role,buf):
 a,b,c=[np.array(z,float)for z in t];n=np.cross(b-a,c-a);l=np.linalg.norm(n)
 if l<1e-9:return False
 n=np.clip(np.rint(n/l*127),-127,127).astype('i1');rgb=np.clip(np.rint(np.array(col)*255),0,255).astype('u1');rgb=np.tile(rgb,(3,1))if rgb.ndim==1 else rgb
 for v,cc in zip((a,b,c),rgb):buf.extend(struct.pack('<3f3bB3BB',*v,*n,role,*cc,0))
 return True
def bounds(tri):A=np.array(tri);return A.min(0),A.max(0)
def overlap_any(lo,hi,owner):return any((name==owner or name=='*') and np.all(lo<=b)and np.all(hi>=a) for name,a,b,k in occupied)
for a in charts:
 name=a['name'];o=np.array(a['origin']);u=np.array(a['right']);n=np.array(a['normal']);family=a['family'];cache={};sourceHit={};colorSamples=[];buf=bytearray();fragCount=0;discarded=0;closed=0;minFront=10;maxBack=0;minBack=10;minRodClearance=1e9;rodMaxPenetration=0;rodSampleCount=0;rodCount=0;backSamples=0;frontSamples=0;trisCount=0;surfaceCandidates=0;patchVerts=[];geoArea=0.
 def depth(x,y):
  k=(round(float(x),7),round(float(y),7))
  if k not in cache:
   q=cast(o,n,u,k[0],k[1],name);cache[k]=None if q is None else q[0];sourceHit[k]=None if q is None else q[1]
  return cache[k]
 def world(x,y,z):return o+u*x+np.array([0,y,0])+n*z
 for f in a['fragments']:
  poly=[tuple(v)for v in f['poly']];tri=[tuple(tuple(v)for v in t)for t in f['tri']];L=max(math.dist(t[i],t[(i+1)%3])for t in tri for i in range(3));lev=1
  for i in range(lev):tri=[q for t in tri for q in subtri(t)]
  tri=[t if cross(*t)>0 else (t[0],t[2],t[1]) for t in tri if abs(cross(*t))>1e-9]
  if not tri:discarded+=1;continue
  pts=set(p for t in tri for p in t);D={p:depth(*p)for p in pts};surfaceCandidates+=len(pts)
  if any(v is None for v in D.values()):discarded+=1;continue
  th=rng.uniform(.062,.109)*(1.13 if family in (0,3)else .85);F={p:D[p]+th*(.85+.13*math.sin(p[0]*13.7+p[1]*8.3+a['id']))for p in pts};B={p:D[p]-.0025 for p in pts}
  localMin=1e9;localMax=-1e9;localFront=1e9;good=True;sampleN=0
  for t in tri:
   for weights in [(1/3,1/3,1/3),(.5,.5,0),(.5,0,.5),(0,.5,.5)]:
    xy=tuple(sum(t[k][j]*weights[k]for k in range(3))for j in range(2));d=depth(*xy)
    if d is None:good=False;break
    bv=sum(B[t[k]]*weights[k]for k in range(3))-d;fv=sum(F[t[k]]*weights[k]for k in range(3))-d
    localMin=min(localMin,bv);localMax=max(localMax,bv);localFront=min(localFront,fv);sampleN+=1
   if not good:break
  # reject difficult pieces; no global threshold relaxation, no deep contact
  if not good or localMin<-.025 or localMax>.035 or localFront<.022:discarded+=1;continue
  fp={p:world(*p,F[p])for p in pts};bp={p:world(*p,B[p])for p in pts};vv=list(fp.values())+list(bp.values());lo,hi=bounds(vv)
  if overlap_any(lo,hi,name):discarded+=1;continue
  # Derive boundary from cap edge multiplicity (triangulation refinement shares exact midpoint keys).
  E={}
  for t in tri:
   for i in range(3):
    key=tuple(sorted((t[i],t[(i+1)%3])));e=E.get(key);E[key]=(1,t[i],t[(i+1)%3]) if e is None else (e[0]+1,e[1],e[2])
  if any(v[0]>2 for v in E.values()):discarded+=1;continue
  edges=[(p,q)for c,p,q in E.values()if c==1]
  # Boundary degree must be exactly 2. The back and front caps and all edge
  # quads then form a closed combinatorial manifold.
  deg={}
  for p,q in edges:deg[p]=deg.get(p,0)+1;deg[q]=deg.get(q,0)+1
  if not edges or any(x!=2 for x in deg.values()):discarded+=1;continue
  try:
   actual={p:source_rgb(a['district'],sourceHit[(round(p[0],7),round(p[1],7))],world(*p,D[p]))for p in pts}
  except (ValueError,np.linalg.LinAlgError):discarded+=1;continue
  median=np.median(list(actual.values()),axis=0);colorSamples.extend(actual.values());scale=rng.uniform(.88,1.15)
  neutral=np.array([.40,.36,.31]) if family==0 else np.array([.31,.25,.19]) if family==1 else np.array([.49,.45,.39]) if family==2 else np.array([.33,.33,.31])
  # Preserve the source local hue; small base/inner layer separation only.
  color=np.clip(median*.80*scale+neutral*.20,0,1);vertexColor={p:np.clip(actual[p]*.55*scale+color*.45,0,1)for p in pts};colEdge=np.clip(color*.68+np.array([.025,.018,.012]),0,1)
  local=bytearray();valid=True
  for t in tri:
   # u cross vertical is +n. Front winding CCW; back reversed.
   valid&=encode_tri([fp[p]for p in t],[vertexColor[p]for p in t],0,local);valid&=encode_tri([bp[p]for p in reversed(t)],color*.60,1,local)
  for p,q in edges:
   valid&=encode_tri([fp[q],fp[p],bp[p]],colEdge,1,local);valid&=encode_tri([fp[q],bp[p],bp[q]],colEdge,1,local)
  if not valid:discarded+=1;continue
  # Exact welding audit using local positions stored as float32. Closed volume,
  # no boundary/nonmanifold or degenerate triangles. Source embedding only on back cap.
  V=np.frombuffer(local,dtype=np.dtype([('p','<f4',3),('n','i1',3),('role','u1'),('c','u1',3),('pad','u1')]))['p'];unique,inv=np.unique(V,axis=0,return_inverse=True);I=inv.reshape(-1,3);ee={}
  for t in I:
   for p,q in zip(t,np.roll(t,-1)):key=tuple(sorted((int(p),int(q))));ee[key]=ee.get(key,0)+1
  if any(z!=2 for z in ee.values())or any(len(set(t))!=3 for t in I):discarded+=1;continue
  # Surface contact with original at each back vertex (2.5mm embed), side surfaces terminate there.
  buf.extend(local);fragCount+=1;closed+=1;patchVerts.extend(vv);geoArea+=sum(abs(cross(*t))*.5 for t in tri);minFront=min(minFront,localFront);minBack=min(minBack,localMin);maxBack=max(maxBack,localMax);backSamples+=sampleN+len(pts);frontSamples+=sampleN+len(pts)
 # Exposed metal ribs in intentionally omitted cells, with source-backed endpoints.
 for m in a['missing']:
  cell=m['cell'];C=np.array(m['seed']);lo,hi=np.array(cell).min(0),np.array(cell).max(0)
  if not pt_inside(a['boundary'],C)or np.linalg.norm(hi-lo)<.18:continue
  # tangent span inside convex missing cell: keep clear of visible fractured caps.
  axis=np.array([1.,0.])if family in(0,2)else np.array([0.,1.]);span=.34*(hi[0]-lo[0] if axis[0] else hi[1]-lo[1]);N=5
  points=[C+axis*(span*(2*i/(N-1)-1)) for i in range(N)]
  if any(not pt_inside(cell,q)or not pt_inside(a['boundary'],q) for q in points):continue
  d=[depth(*q)for q in points]
  if any(x is None for x in d):continue
  rad=min(.014,.10*span);center=[world(*q,z+(rad*.67+.036*math.sin(math.pi*i/(N-1))))for i,(q,z)in enumerate(zip(points,d))]
  rings=[];basis=np.array([0,1,0])if axis[0] else u
  for p in center:
   rings.append([p+rad*(basis*math.cos(j*math.tau/8)+n*math.sin(j*math.tau/8))for j in range(8)])
  vv=[p for r in rings for p in r];lo3,hi3=bounds(vv)
  if overlap_any(lo3,hi3,name):continue
  rb=bytearray();metal=(.31,.17,.08)
  for k in range(N-1):
   for j in range(8):
    h=(j+1)%8;encode_tri([rings[k][j],rings[k+1][j],rings[k+1][h]],metal,2,rb);encode_tri([rings[k][j],rings[k+1][h],rings[k][h]],metal,2,rb)
  for j in range(8):
   h=(j+1)%8;encode_tri([center[0],rings[0][h],rings[0][j]],metal,2,rb);encode_tri([center[-1],rings[-1][j],rings[-1][h]],metal,2,rb)
  if len(rb)!=((N-1)*16+16)*60:continue
  Rv=np.frombuffer(rb,dtype=np.dtype([('p','<f4',3),('n','i1',3),('role','u1'),('c','u1',3),('pad','u1')]))['p'].astype(float).reshape(-1,3,3)
  def gap(v):
   z=v-o;xx=float(z@u);yy=float(z[1]);h=depth(xx,yy);return None if h is None else float(z@n-h)
  gv=[gap(v)for t in Rv for v in (*t,t.mean(0),(t[0]+t[1])*.5,(t[1]+t[2])*.5,(t[2]+t[0])*.5)]
  ends=[[gap(v)for v in rings[k]]for k in [0,-1]]
  if any(x is None for x in gv)or any(x is None for e in ends for x in e)or min(gv)<-.019 or any(min(e)>.002 for e in ends):continue
  rodUV,inv=np.unique(Rv.astype('<f4').reshape(-1,3),axis=0,return_inverse=True);TI=inv.reshape(-1,3);ed={}
  for t in TI:
   for k in range(3):key=tuple(sorted((int(t[k]),int(t[(k+1)%3]))));ed[key]=ed.get(key,0)+1
  if any(x!=2 for x in ed.values())or any(len(set(t))!=3 for t in TI):continue
  buf.extend(rb);patchVerts.extend(vv);rodCount+=1;minRodClearance=min(minRodClearance,min(gv));rodMaxPenetration=max(rodMaxPenetration,-min(gv));rodSampleCount+=len(gv)
 if fragCount<3:
  print('reject patch',a['id'],fragCount,discarded,flush=True);continue
 lo,hi=bounds(patchVerts);vcount=len(buf)//20;panels.append({'id':a['id'],'district':a['district'],'family':family,'name':name,'offset':offset,'vertices':vcount,'triangles':vcount//3,'lo':lo.tolist(),'hi':hi.tolist(),'origin':a['origin'],'normal':a['normal'],'right':a['right'],'width':a['width'],'height':a['height'],'fragments':fragCount,'rods':rodCount})
 raw.extend(buf);offset+=vcount
 proof.append({'id':a['id'],'district':a['district'],'family':family,'closedFragments':closed,'discardedFragments':discarded,'rodCount':rodCount,'rodMinimumSignedGap':minRodClearance if rodCount else None,'rodMaxIntendedEmbed':rodMaxPenetration,'rodSamples':rodSampleCount,'surfaceArea':geoArea,'minimumFrontClearance':minFront,'minimumBackContact':minBack,'maximumBackGap':maxBack,'backSamples':backSamples,'frontSamples':frontSamples,'sourceQueries':len(cache),'sourceAlbedoSamples':len(colorSamples),'sourceAlbedoMedian':np.median(colorSamples,axis=0).tolist()if colorSamples else [],'vertexCount':vcount,'triangles':vcount//3})
 print('patch',a['id'],a['district'],fragCount,'removed',discarded,'rods',rodCount,'area',round(geoArea,3),'clear',round(minFront,3),'back',round(minBack,3),round(maxBack,3),flush=True)
Path('panels.bin').write_bytes(raw);Path('panels.json').write_text(json.dumps(panels,indent=2));d={'sourceMeshes':len(man),'sourceTriangles':sum(m['triangles']for m in man),'districts':sorted(set(x['district']for x in panels)),'charts':len(panels),'fragments':sum(x['closedFragments']for x in proof),'rodCount':sum(x['rodCount']for x in proof),'rodSamples':sum(x['rodSamples']for x in proof),'rodMaximumIntendedEmbed':max(x['rodMaxIntendedEmbed']for x in proof),'triangles':sum(x['triangles']for x in proof),'surfaceArea':sum(x['surfaceArea']for x in proof),'frontSamples':sum(x['frontSamples']for x in proof),'backSamples':sum(x['backSamples']for x in proof),'minimumFrontClearance':min(x['minimumFrontClearance']for x in proof),'minimumBackContact':min(x['minimumBackContact']for x in proof),'maximumBackGap':max(x['maximumBackGap']for x in proof),'sourceQueries':sum(x['sourceQueries']for x in proof),'sourceAlbedoSamples':sum(x['sourceAlbedoSamples']for x in proof),'bytes':len(raw),'sha':hashlib.sha256(raw).hexdigest(),'patches':proof}
Path('conformance.json').write_text(json.dumps(d,indent=2));print('TOTAL',len(panels),d['districts'],d['fragments'],d['rodCount'],d['triangles'],flush=True)
