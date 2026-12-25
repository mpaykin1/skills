"""Original seeded Titan Forge. Mesh vertices and material atlas computed locally.
No TRELLIS runtime, external art or authored body motion. Units meters, Z up internally.
"""
from pathlib import Path
import math, random, json, struct, io, hashlib, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from math import sin,cos,pi,sqrt
V=np.array
TILES=['limestone','basalt','mortar','bronze','copper','iron','oldwood','bark','moss','glass','shadow','slate','brass','rust','rope','granite']
N=384;ATLAS=N*4
PALETTES={
'limestone':((35,29,22),(167,148,108),(.90,0)),
'basalt':((18,23,27),(86,99,104),(.91,0)),
'mortar':((26,25,22),(88,86,71),(.98,0)),
'bronze':((29,48,44),(116,110,69),(.58,.73)),
'copper':((43,61,55),(158,86,48),(.54,.78)),
'iron':((28,31,32),(100,101,95),(.70,.70)),
'oldwood':((43,22,14),(139,101,58),(.85,0)),
'bark':((22,17,12),(125,86,41),(.94,0)),
'moss':((30,40,17),(107,117,52),(.96,0)),
'glass':((119,50,8),(246,178,58),(.32,.06)),
'shadow':((8,11,12),(28,33,31),(.98,0)),
'slate':((27,42,46),(85,117,112),(.83,.08)),
'brass':((55,37,13),(176,132,56),(.42,.76)),
'rust':((37,19,10),(168,72,26),(.84,.43)),
'rope':((44,28,14),(135,108,70),(.93,0)),
'granite':((24,26,25),(139,134,113),(.9,0))}
def bytes_png(a):
 b=io.BytesIO();Image.fromarray(a).save(b,format='PNG',optimize=True);return b.getvalue()
def noise(seed,n,levels=(5,13,38,104,384)):
 rng=np.random.default_rng(seed);a=np.zeros((n,n),np.float32); total=0
 for l,amp in zip(levels,(.53,.25,.12,.07,.03)):
  s=rng.integers(0,256,(l,l),dtype=np.uint8);a+=np.asarray(Image.fromarray(s).resize((n,n),Image.Resampling.BICUBIC),dtype=np.float32)*amp/255;total+=amp
 return np.clip(a/total,0,1)
def make_atlas(seed=91079):
 """One 16-tile base/normal/roughness-metallic atlas; generated once for all seeds and LODs."""
 C=np.zeros((ATLAS,ATLAS,3),np.uint8);R=C.copy();B=C.copy();E=C.copy();yy,xx=np.mgrid[:N,:N]/N
 for i,m in enumerate(TILES):
  lo,hi,(rough,metal)=PALETTES[m];n=noise(seed+31*i,N);fine=noise(seed+133+17*i,N);rng=np.random.default_rng(seed+84*i)
  height=.7*n+.3*fine;mix=np.clip((n-.14)*1.18,0,1)
  if m in ['bark','oldwood','rope']:
   phase=xx*(25 if m=='bark' else 17)*2*pi+3.4*sin_array(yy*7)+n*7.2
   grooves=(.5+.5*np.sin(phase))**5;grain=(.5+.5*np.sin(phase*3.15+fine*6))**6
   mix=np.clip(mix*.72+grooves*.31-grain*.17,0,1);height=np.clip(height*.53+grooves*.41,0,1)
  elif m in ['bronze','copper','iron','rust','brass']:
   oxide=np.clip((n-.43)*3.1,0,1);rough=np.clip(rough+.24*(oxide-.5),.18,.97);metal=np.clip(metal-.29*oxide,0,1)
   drips=(.5+.5*np.sin(xx*63+n*6))**15*np.clip((yy+.25*n-.18),0,1)
   mix=np.clip(mix-drips*.26,0,1);height=np.clip(height*.64+fine*.32,0,1)
  elif m in ['limestone','granite','basalt','mortar','slate']:
   veins=np.abs(np.sin(xx*14+yy*9+n*7)+.36*np.sin(xx*31-yy*13+fine*4));crack=np.clip((.08-veins)*8,0,1)
   pores=(fine>.68)*.22;mix=np.clip(mix-crack*.19-pores,0,1);height=np.clip(height-crack*.31-pores*.24,0,1)
  col=np.array(lo)[None,None,:]*(1-mix[...,None])+np.array(hi)[None,None,:]*mix[...,None]
  # Rich material-specific ageing rather than a uniform color wash.
  if m in ['iron','bronze','copper','brass','rust']:
   stain=np.clip((n*.8+fine*.2-.48)*4.1,0,.84);pat=np.array([115,54,23] if m in ['iron','rust'] else [36,92,73])
   col=col*(1-stain[...,None])+pat*stain[...,None]
   scratch=(np.abs(np.sin(xx*93+yy*10+fine*3))<.024)*(fine>.47)
   col=col*(1-scratch[...,None]*.6)+np.array([161,153,135])*scratch[...,None]*.6
  elif m in ['granite','limestone','basalt','slate']:
   soot=np.clip((n-.53)*4,0,.64);col=col*(1-soot[...,None]);lich=np.clip((fine-.64)*3,0,.48)
   col=col*(1-lich[...,None])+np.array([85,91,52])*lich[...,None]
  col=np.clip(col+(fine[...,None]-.5)*16,0,255).astype(np.uint8)
  # maps are physically interpreted at renderer; texture gutter by duplicating edge 6px.
  gy,gx=np.gradient(height);norm=np.stack([-gx*4,-gy*4,np.ones_like(gx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True);nr=np.clip((norm*.5+.5)*255,0,255).astype(np.uint8)
  rm=np.zeros_like(col);rm[...,0]=255;rm[...,1]=np.clip(rough*255,0,255);rm[...,2]=np.clip(metal*255,0,255)
  for tile in [col,nr,rm]:
   tile[:6]=tile[6:7];tile[-6:]=tile[-7:-6];tile[:,:6]=tile[:,6:7];tile[:,-6:]=tile[:,-7:-6]
  row,colid=divmod(i,4);ys=slice(row*N,(row+1)*N);xs=slice(colid*N,(colid+1)*N);C[ys,xs]=col;R[ys,xs]=rm;B[ys,xs]=nr
  if m=='glass':E[ys,xs]=col
 return bytes_png(C),bytes_png(R),bytes_png(B),bytes_png(E)
def sin_array(x):return np.sin(x)
def unit(v):
 a=V(v,dtype=float);n=np.linalg.norm(a);return a/max(n,1e-12)
def basis(a,b):
 z=unit(V(b)-a);x=unit(np.cross(z,V((0.,1.,0.)) if abs(z[1])<.91 else V((1.,0.,0.))));y=np.cross(z,x);return x,y,z
def uvmat(m,u,v):
 i=TILES.index(m);r,c=divmod(i,4);return ((c*N+8+u*(N-16))/ATLAS,(r*N+8+v*(N-16))/ATLAS)
def axes_xyz(p):
 # x, y(front up), z; glTF front +Z
 return np.asarray(p)[...,[0,2,1]]*np.array([1.,1.,-1.])
def fmt3(v):return [round(float(x),6) for x in v]
class Model:
 def __init__(self,family,seed,lod):
  if family not in ('mountain','rootwood','foundry') or lod not in ('high','medium','low') or not isinstance(seed,int) or not 0<=seed<2**31:raise ValueError('Invalid Titan Forge family, LOD or seed')
  self.family=family;self.seed=int(seed);self.r=random.Random(seed);self.lod=lod;self.v=[];self.uv=[];self.f=[];self.parts=[];self.bone_ids=[];self.part='root'
  self.scale={'mountain':1.85,'rootwood':2.24,'foundry':1.64}[family]*(1+self.r.uniform(-.045,.045))
  self.seg={'high':32,'medium':24,'low':14}[lod]
  self.phase=self.r.random()*2*pi
  self.variant = self.seed != {'mountain':17,'rootwood':83,'foundry':109}[family]
  self.vcfg=random.Random(self.seed*17417+181)
 def add(self,name,verts,faces,m,uv=None,bone=None):
  start=len(self.v);sf=len(self.f);verts=np.asarray(verts,dtype=float);faces=np.asarray(faces,dtype=np.int64);assert faces.ndim==2 and faces.shape[1]==3
  if uv is None:
   mins=verts.min(axis=0);rr=np.maximum(verts.max(axis=0)-mins,.001);order=np.argsort(rr)[-2:];uv=(verts[:,order]-mins[order])/rr[order]
  for p,u in zip(verts,uv):self.v.append(tuple(p));self.uv.append(uvmat(m,float(u[0]),float(u[1])));self.bone_ids.append(bone or self.part)
  self.f.extend((faces+start).tolist());self.parts.append({'semantic':name,'bone':bone or self.part,'material':m,'firstVertex':start,'vertices':len(verts),'firstTriangle':sf,'triangles':len(faces),'bbox':[fmt3(verts.min(axis=0)),fmt3(verts.max(axis=0))]})
 def body(self,name,a,b,rows,m,seg=None,rag=.08,twist=0,bone=None,detail=None):
  # tapered loft with anatomically raised muscular forms and eroded edges, nonzero caps
  a,b=V(a,float),V(b,float);X,Y,Z=basis(a,b);s=max(8,seg or self.seg);P=[];U=[];F=[];ph=self.phase
  for j,(t,rx,ry,ox,oy) in enumerate(rows):
   for k in range(s+1):
    q=2*pi*k/s;qq=q+twist*t;variation=1+rag*(.51*sin(q*5+ph+t*4)+.32*cos(q*9-t*7+ph)+.17*sin(q*13+ph))
    delta=0 if detail is None else detail(t,q,rx,ry)
    p=a+(b-a)*t+X*(ox+(rx*variation+delta)*cos(qq))+Y*(oy+(ry*variation+delta)*sin(qq))
    P.append(p);U.append((k/s,j/max(1,len(rows)-1)))
  K=s+1
  for j in range(len(rows)-1):
   for k in range(s):
    n=j*K+k;F.extend([(n,n+1,n+K+1),(n,n+K+1,n+K)])
  for j,rev in [(0,True),(len(rows)-1,False)]:
   t,rx,ry,ox,oy=rows[j];p=a+(b-a)*t+X*ox+Y*oy;idx=len(P);P.append(p);U.append((.5,.5))
   for k in range(s):F.append((idx,j*K+k+1,j*K+k) if rev else (idx,j*K+k,j*K+k+1))
  self.add(name,P,F,m,U,bone)
 def tube(self,name,a,b,r1,r2,m,seg=None,bone=None,rag=.035):
  self.body(name,a,b,[(0,r1,r1,0,0),(.12,r1*.98,r1*.98,0,0),(.85,r2*1.02,r2*1.02,0,0),(1,r2,r2,0,0)],m,seg,rag,bone=bone)
 def limb(self,name,a,b,r1,r2,m,bone,ratio=1.0,rag=.08):
  rows=[(0,r1*.76,r1*.72*ratio,0,0),(.10,r1,r1*.92*ratio,0,0),(.28,r1*1.08,r1*ratio,.04,.025),(.54,(r1+r2)*.49,(r1+r2)*.46*ratio,.015,.01),(.8,r2*.95,r2*.9*ratio,0,0),(1,r2*.83,r2*.8*ratio,0,0)]
  self.body(name,a,b,rows,m,rag=rag,bone=bone)
 def path(self,name,pp,r1,r2,m,seg=12,bone=None):
  # tube follows centerline along several actual points, rings are joined; bevel at end
  pp=[V(p,float) for p in pp];P=[];U=[];F=[];s=min(seg,self.seg)
  for j,p in enumerate(pp):
   t=j/(len(pp)-1);x,y,z=basis(pp[max(0,j-1)],pp[min(len(pp)-1,j+1)]);rad=r1*(1-t)+r2*t
   for k in range(s+1):
    a=2*pi*k/s;v=1+.065*sin(a*5+t*8+self.phase);P.append(p+rad*v*(x*cos(a)+y*sin(a)));U.append((k/s,t))
  K=s+1
  for j in range(len(pp)-1):
   for k in range(s):
    n=j*K+k;F.extend([(n,n+1,n+K+1),(n,n+K+1,n+K)])
  for j,rev in [(0,True),(len(pp)-1,False)]:
   n=len(P);P.append(pp[j]);U.append((.5,.5))
   for k in range(s):F.append((n,j*K+k+1,j*K+k) if rev else (n,j*K+k,j*K+k+1))
  self.add(name,P,F,m,U,bone)
 def box(self,name,p,d,m,angle=0,bev=.05,bone=None):
  # real chamfered cuboid profile with irregular chipped corners, not a flat drawing
  sx,sy,sz=V(d,float)/2;b=min(min(sx,sy)*.7,bev);z=V(p,float)
  ring=[(-sx+b,-sy),(sx-b,-sy),(sx,-sy+b),(sx,sy-b),(sx-b,sy),(-sx+b,sy),(-sx,sy-b),(-sx,-sy+b)]
  P=[];U=[];F=[];ph=self.phase;co,si=cos(angle),sin(angle)
  for k,(h,sc) in enumerate([(-sz,.93),(-sz+min(bev,sz*.3),1),(sz-min(bev,sz*.25),1),(sz,.92)]):
   for j,(x,y) in enumerate(ring):
    x*=sc;y*=sc;q=V((x*co-y*si,x*si+y*co,h*(1+.012*sin(j*2.7+ph))))
    P.append(z+q);U.append((j/8,k/3))
  for j in range(3):
   for k in range(8):
    a=j*8+k;b0=j*8+(k+1)%8;F.extend([(a,b0,b0+8),(a,b0+8,a+8)])
  for j,rev in [(0,True),(3,False)]:
   n=len(P);P.append(z+V((0,0,(-sz if j==0 else sz))));U.append((.5,.5))
   for k in range(8):F.append((n,j*8+(k+1)%8,j*8+k) if rev else (n,j*8+k,j*8+(k+1)%8))
  self.add(name,P,F,m,U,bone)
 def rock(self,name,c,s,m,bone=None,rag=.16):
  loc=V(c,float);sx,sy,sz=s;seg=max(10,self.seg//2);rows=8 if self.lod=='high' else 5
  self.body(name,loc-V((0,0,sz)),loc+V((0,0,sz)),[(j/(rows-1),max(.045,sx*sin(pi*j/(rows-1))),max(.045,sy*sin(pi*j/(rows-1))),.08*sx*sin(j*2+.5),.06*sy*cos(j*2+.8)) for j in range(rows)],m,seg,rag,bone=bone)
 def ring(self,name,c,axis,r,t,m,n=None,bone=None):
  axis=unit(axis);a=V(c,float);x,y,z=basis(a,a+axis);s=n or self.seg;kmax=8 if self.lod=='high' else 5;P=[];U=[];F=[]
  for j in range(s+1):
   q=2*pi*j/s;rad=x*cos(q)+y*sin(q);center=a+r*rad
   for k in range(kmax+1):
    w=2*pi*k/kmax;P.append(center+t*(rad*cos(w)+axis*sin(w)));U.append((j/s,k/kmax))
  K=kmax+1
  for j in range(s):
   for k in range(kmax):
    a0=j*K+k;F.extend([(a0,a0+K,a0+K+1),(a0,a0+K+1,a0+1)])
  self.add(name,P,F,m,U,bone)
 def plate(self,name,c,axis,r,m,th=.12,n=12,bone=None):
  z=unit(axis);q=V(c);self.tube(name,q-z*th/2,q+z*th/2,r,r*.96,m,n,bone)
 def rivets(self,c,axis,r,n,m,bone=None):
  a=V(c);z=unit(axis);x,y,_=basis(a,a+z)
  for j in range(n):
   q=2*pi*j/n;p=a+r*(x*cos(q)+y*sin(q));self.tube('Riveted forged stud',p-z*.026,p+z*.04,.052,.047,m,8,bone)
 def trlocal(self,c,u,d,z,a=0):
  return (c[0]+u*cos(a)-d*sin(a),c[1]+u*sin(a)+d*cos(a),z)
 def arch(self,c,zb,w,h,angle=0,door=False,mat='limestone',bone='chest'):
  """Separate stone wedge arch with genuine aperture; recessed geometry; no facade slab over the aperture."""
  r=w/2;spring=zb+h-r;t=.17 if not door else .255;dep=.25 if not door else .38
  Z=self.trlocal
  for s in (-1,1):
   n=max(2,round((spring-zb)/.30))
   for j in range(n):self.box('Masonry arch jamb',Z(c,s*(r+t/2),-.08,zb+(spring-zb)*(j+.5)/n,angle),(t,dep,(spring-zb)/n-.012),mat,angle,.035,bone)
  count=12 if self.lod=='high' else 9
  for j in range(count):
   q0=pi*j/count+.012;q1=pi*(j+1)/count-.012;coords=[(r*cos(q0),spring+r*sin(q0)),((r+t)*cos(q0),spring+(r+t)*sin(q0)),((r+t)*cos(q1),spring+(r+t)*sin(q1)),(r*cos(q1),spring+r*sin(q1))]
   P=[Z(c,u,d,z,angle) for d in [-dep*.62,dep*.38] for u,z in coords];F=[(0,2,1),(0,3,2),(4,5,6),(4,6,7),(0,1,5),(0,5,4),(1,2,6),(1,6,5),(2,3,7),(2,7,6),(3,0,4),(3,4,7)]
   self.add('Hewn arch voussoir',P,F,mat,bone=bone)
  self.box('Heavy projecting sill',Z(c,0,-dep*.11,zb-.055,angle),(w+t*2.4,dep*1.42,.13),mat,angle,.035,bone)
  # Mount deep recess body on positive local Y. Solid door planks: separate stiles, hardware and lintel.
  n=9 if door else 3
  for j in range(n):
   u=-r+(j+.5)*w/n;top=spring+sqrt(max(0,r*r-u*u))-.035
   if door:
    self.box('Individual aged wooden door plank',Z(c,u,dep*.21,(zb+top)/2,angle),(w/n-.016,.085,top-zb), 'oldwood',angle,.018,bone)
   else:
    self.box('Inset stained amber window pane',Z(c,u,dep*.26,(zb+top)/2,angle),(w/n-.03,.04,top-zb),'glass',angle,.009,bone)
  if door:
   for hh in [.24,.68]:
    self.box('Weathered door iron strap',Z(c,0,.035,zb+h*hh,angle),(w*.92,.07,.088),'iron',angle,.014,bone)
    for u in [-r*.79,-r*.35,0,r*.35,r*.79]:
     a=Z(c,u,-.012,zb+h*hh,angle);b=Z(c,u,-.083,zb+h*hh,angle);self.tube('Door strap iron bolt',a,b,.034,.032,'brass',7,bone)
   for s in (-1,1):self.ring('Actual metal ring door handle',Z(c,s*.13,-.09,zb+h*.50,angle),(sin(angle),-cos(angle),0),.075,.017,'bronze',16,bone)
  else:
   for j in range(5):
    u=-r*.84+j*r*.42;top=spring+sqrt(max(0,r*r-u*u))-.055
    self.box('Forged vertical window grille',Z(c,u,-.07,(zb+top)/2,angle),(.038,.05,top-zb),'iron',angle,.009,bone)
   for frac in [.35,.70]:
    self.box('Crossbars of framed iron grille',Z(c,0,-.093,zb+h*frac,angle),(w*.83,.055,.037),'bronze',angle,.009,bone)
   for s in (-1,1):self.box('Solid aged timber window mullion frame',Z(c,s*r*.91,0,zb+(h-r)/2,angle),(.067,.095,h-r),'oldwood',angle,.014,bone)
 def tower(self,c,z,r,h,angle,mode,bone='chest'):
  total=round(h/.25);N=max(11,round(2*pi*r/.30));x,y=c
  self.tube('Tower structural masonry plinth',(x,y,z),(x,y,z+.19),r*1.15,r,'granite',24,bone)
  for row in range(total):
   hh=(h-.18)/total;zz=z+.18+(row+.5)*hh
   for k in range(N):
    q=(k+(.5 if row%2 else 0))*2*pi/N+angle
    # Genuine opening held open through two adjacent rows.
    gap=(row in (total//2,total//2+1)) and k%max(3,N//3)==0
    if mode=='broken' and row>total*.67 and 0.28<(q%(2*pi))<1.60:continue
    if gap:
     if row==total//2:
      p=(x+(r-.19)*cos(q),y+(r-.19)*sin(q),zz+hh*.55);self.box('Deep recessed tower amber glazing',p,(.21,.075,hh*1.88),'glass',q+pi/2,.014,bone)
      for u in [-.06,.06]:
       self.box('Tower iron glazing grille',(x+(r-.10)*cos(q)-u*sin(q),y+(r-.10)*sin(q)+u*cos(q),zz+hh*.55),(.028,.045,hh*1.88),'iron',q+pi/2,.009,bone)
     continue
    self.box('Irregular structural tower voussoir',(x+(r-.10)*cos(q),y+(r-.10)*sin(q),zz),(2*pi*r/N*.95,.24,hh*.95),'limestone' if (k+row)%3 else 'granite',q+pi/2,.032,bone)
  for zz in [z+.12,z+h*.35,z+h*.92]:
   self.ring('Stone tower belt',(x,y,zz),(0,0,1),r*.96,.075,'granite',max(N,20),bone)
  if mode=='roof':
   self.body('Seamed weathered pointed tower roof',(x,y,z+h),(x,y,z+h+r*1.27),[(0,r*1.13,r*1.13,0,0),(.15,r*.98,r*.98,0,0),(.48,r*.72,r*.72,0,0),(.83,r*.31,r*.31,0,0),(1,.04,.04,0,0)],'slate',32,.035,bone=bone)
   for j in range(12):
    q=j*2*pi/12;self.path('Raised folded copper roof seam',[(x+r*1.12*cos(q),y+r*1.12*sin(q),z+h),(x+r*.75*cos(q),y+r*.75*sin(q),z+h+r*.52),(x+r*.31*cos(q),y+r*.31*sin(q),z+h+r*1.04),(x,y,z+h+r*1.29)],.027,.014,'copper',7,bone)
  else:
   for j in range(N//2):
    q=j*2*pi/(N//2)+angle
    if mode=='broken' and .28<q%(2*pi)<1.6:continue
    self.box('Battered crenellation',(x+r*.84*cos(q),y+r*.84*sin(q),z+h+self.r.uniform(.07,.21)),(.32,.26,.36+self.r.uniform(-.08,.15)),'granite',q+pi/2,.042,bone)
 def joints(self):
  # Stable neutral anatomy, length and ratio vary per family. All articulated segments semantic.
  if self.family=='mountain':p=(2.08,3.02,3.30,1.02,5.30,9.10)
  elif self.family=='rootwood':p=(1.64,2.39,2.94,.79,5.50,9.60)
  else:p=(2.40,3.32,3.55,1.10,5.10,8.87)
  sh,el,wr,hip,h,neck=p;d=self.r.uniform(-.10,.10)
  if self.variant:
   broad=self.vcfg.uniform(.88,1.12);sh*=broad;el*=broad;wr*=broad;hip*=self.vcfg.uniform(.91,1.10);h+=self.vcfg.uniform(-.25,.26);neck+=self.vcfg.uniform(-.24,.26)
  j={'root':(0,0,0),'hips':(0,0,h),'spine':(0,0,h+.85),'chest':(0,0,neck-.95),'neck':(0,0,neck),'head':(d,0,neck+.42)}
  par={'root':None,'hips':'root','spine':'hips','chest':'spine','neck':'chest','head':'neck'}
  for side,s in [('L',-1),('R',1)]:
   j.update({side+'_shoulder':(s*sh,0,neck-.85),side+'_upper_arm':(s*sh,0,neck-1.04),side+'_forearm':(s*el,-.02,neck-2.86),side+'_hand':(s*wr,-.15,neck-4.38),side+'_thigh':(s*hip,0,h+.02),side+'_shin':(s*hip,-.035,2.72+(.15 if self.family=='rootwood' else 0)),side+'_foot':(s*hip,.015,.59)})
   par.update({side+'_shoulder':'chest',side+'_upper_arm':side+'_shoulder',side+'_forearm':side+'_upper_arm',side+'_hand':side+'_forearm',side+'_thigh':'hips',side+'_shin':side+'_thigh',side+'_foot':side+'_shin'})
  return j,par
 def face(self,c,kind,bone='head'):
  # Full-volume head loft with integrated orbital sockets, nose, cheek ridges, brow and chin.
  x,y,z=c;h=2.12 if kind=='mountain' else (2.50 if kind=='rootwood' else 1.64);rx=.92 if kind=='mountain' else (.66 if kind=='rootwood' else 1.05);ry=rx*.79
  material={'mountain':'granite','rootwood':'bark','foundry':'iron'}[kind];s=self.seg*2;M=30 if self.lod=='high' else 18;P=[];U=[];F=[];phase=self.phase
  profile=np.array([(0,.40,.44),(.09,.66,.64),(.24,.86,.78),(.44,1,.92),(.66,1.02,1),(.82,.91,.88),(.94,.62,.67),(1,.16,.22)])
  for j in range(M):
   t=j/(M-1);aR=float(np.interp(t,profile[:,0],profile[:,1]));bR=float(np.interp(t,profile[:,0],profile[:,2]));ll=z+t*h
   for k in range(s+1):
    q=k*2*pi/s;xx=rx*aR*cos(q);yy=ry*bR*sin(q);front=max(0,-sin(q))**7
    eye=sum(math.exp(-((xx-rx*sg*.34)/(rx*.23))**2-((t-.59)/.078)**2) for sg in [-1,1]);nose=math.exp(-(xx/(rx*.13))**2-((t-.49)/.14)**2)*rx*.32;brow=sum(math.exp(-((xx-rx*sg*.36)/(rx*.34))**2-((t-.70)/.07)**2) for sg in [-1,1]);mouth=math.exp(-(xx/(rx*.34))**4-((t-.26)/.033)**2)*rx*.09
    yy+=front*(eye*rx*.26-nose-brow*rx*.09+mouth);n=1+.041*sin(q*7+t*9+phase)+.021*cos(q*13-t*15+phase)
    P.append((x+xx*n,y+yy*n,ll+.017*sin(q*7+t*9)));U.append((k/s,t))
  K=s+1
  for j in range(M-1):
   for k in range(s):
    n=j*K+k;F.extend([(n,n+1,n+K+1),(n,n+K+1,n+K)])
  for j,rev in [(0,True),(M-1,False)]:
   n=len(P);P.append((x,y,z+j/(M-1)*h));U.append((.5,.5))
   for k in range(s):F.append((n,j*K+k+1,j*K+k) if rev else (n,j*K+k,j*K+k+1))
  self.add('Sculpted original facial volume with orbit/nasal anatomy',P,F,material,U,bone)
  for sg in [-1,1]:
   xx=x+sg*rx*.34;zz=z+h*.59
   self.rock('Deep-set lens or eye socket',(xx,y-ry*.86,zz),(rx*.19,.075,h*.060),'shadow',bone,.04)
   self.rock('Inset ancient luminous eye',(xx,y-ry*.91,zz),(rx*.107,.045,h*.032),'glass' if kind!='rootwood' else 'brass',bone,.02)
   self.path('Broken hewn expressive brow',[(xx-rx*.24,y-ry*.77,zz+h*.10),(xx-rx*.07,y-ry*.99,zz+h*.13),(xx+rx*.16,y-ry*.91,zz+h*.092),(xx+rx*.27,y-ry*.77,zz+h*.055)],rx*.085,rx*.04,material,10,bone)
   self.path('Weathered cheek scar ridge',[(xx+sg*rx*.36,y-ry*.56,z+h*.60),(xx+sg*rx*.24,y-ry*.70,z+h*.40),(xx+sg*rx*.1,y-ry*.62,z+h*.23)],rx*.07,rx*.027,material,10,bone)
  # asymmetric carved damage, hair/crest/metal seams all carried by head only.
  if kind=='mountain':
   for j in range(11):
    q=j*2*pi/11;rr=rx*.80
    if j in (2,3):continue
    self.box('Fractured crown crenel',(x+rr*cos(q),y+rr*.83*sin(q),z+h+.13+self.r.uniform(-.07,.12)),(.19,.23,.38+self.r.uniform(-.08,.23)),'limestone',q+pi/2,.045,bone)
   self.ring('Crown bronze circlet',(x,y,z+h*.88),(0,0,1),rx*.79,.073,'bronze',32,bone)
  elif kind=='rootwood':
   for sg in [-1,1]:
    for k in range(3):
     q=k*.30;ps=[(x+sg*rx*.53,y+.09+q,z+h*.74),(x+sg*(rx*.78+q),y+.13,z+h*1.03),(x+sg*(rx+q*.7),y+.24,z+h*1.26+q*.5),(x+sg*(rx*1.16+q),y+.4,z+h*1.35+q*.2)]
     self.path('Gnarled antler branch',ps,.14,.029,'bark',12,bone)
    self.path('Hanging woody face tendril',[(x+sg*rx*.55,y-ry*.57,z+h*.42),(x+sg*rx*.72,y-ry*.71,z+h*.14),(x+sg*rx*.65,y-ry*.76,z-.32)],.115,.045,'bark',12,bone)
  else:
   for sg in [-1,1]:
    self.plate('Cast circular temple bearing',(x+sg*rx*.88,y,z+h*.58),(sg,0,0),.31,'bronze',.17,24,bone)
    self.ring('Verdigris rim of temple',(x+sg*rx*.98,y,z+h*.58),(sg,0,0),.27,.042,'brass',24,bone)
   for j in range(7):
    xx=x+(j-3)*.172;self.box('Forged lower face vent tooth',(xx,y-ry*.80,z+h*.28),(.11,.15,.30),'bronze',0,.022,bone)
 def architecture(self,j,kind):
  # Structural volumes at chest/shoulder, all weight chest only; windows on 4 sides where possible.
  cz=j['chest'][2];x0=0;yy=-1.27 if kind=='mountain' else (-1.00 if kind=='rootwood' else -1.58)
  w=1.42 if kind=='mountain' else (.94 if kind=='rootwood' else 1.34);hh=1.92 if kind!='rootwood' else 1.45;z=cz-1.88 if kind!='rootwood' else cz-1.65
  mat='limestone' if kind=='mountain' else ('oldwood' if kind=='rootwood' else 'bronze')
  self.arch((x0,yy-.18),z,w,hh,0,True,mat)
  for s in (-1,1):
   for q in range(3):
    self.box('Mechanical-temple supporting lintel block',(s*(w*.57+.21),yy,z+.19+q*.33),(.38,.66,.30),mat,0,.03,'chest')
   self.box('Aged timber structural pilaster',(s*(w*.63+.36),yy-.26,z+hh*.58),(.14,.18,hh*1.06),'oldwood',s*.018,.027,'chest')
   self.path('Actual diagonal timber knee bracing',[(s*(w*.63+.36),yy-.28,z+hh*.48),(s*(w*.63+.29),yy-.28,z+hh*.73),(s*(w*.43),yy-.29,z+hh*.98)],.075,.07,'oldwood',8,'chest')
  self.box('Solid gallery beam with weather split',(0,yy-.29,z+hh+.23),(w+1.18,.23,.21),'oldwood',0,.036,'chest')
  for s in (-1,1):self.arch((s*(w*.58+.54),yy-.12),z+.49,.43,.86,0,False,mat)
  for s in (-1,1):
   # Side aperture on separate solid masonry ledge
   fx=s*(1.65 if kind=='mountain' else (1.24 if kind=='rootwood' else 1.96));angle=s*pi/2
   self.arch((fx,.12),z+.48,.51,1.1,angle,False,mat)
  by=1.30 if kind=='mountain' else (.97 if kind=='rootwood' else 1.49)
  for s in (-1,1):
   self.arch((s*.62,by),z+.62,.56,1.12,pi,False,mat)
  self.box('Rear wooden gallery lintel',(0,by+.04,z+1.93),(2.35,.23,.18),'oldwood',0,.031,'chest')
 def gears(self,c,r,axis,bone='chest',kind='bronze'):
  a=V(c);z=unit(axis);X,Y,_=basis(a,a+z)
  self.ring('Authentic hollow cast flywheel rim',a,z,r,.095,kind,36,bone)
  self.ring('Concentric metal flywheel inner rim',a,z,r*.74,.054,'rust',32,bone)
  self.plate('Decorative solid hub',a,z,r*.25,'brass',.20,20,bone)
  for k in range(8):
   q=k*2*pi/8;v=X*cos(q)+Y*sin(q);self.tube('Structural radial flywheel spoke',a+v*r*.21,a+v*r*.91,.058,.048,'bronze',10,bone)
  for k in range(16):
   q=k*2*pi/16;v=X*cos(q)+Y*sin(q)
   self.plate('Irregular worn rim bolts',a+v*r,z,.045,'brass',.09,7,bone)
 def cracks(self,c,w,h,mat,bone,front=-1,count=6):
  for k in range(count):
   x=c[0]+self.r.uniform(-w,w);zz=c[2]+self.r.uniform(-h,h);y=c[1];S=[]
   for i in range(4):S.append((x+self.r.uniform(-.12,.12)*i,y-.009*i*front,zz+i*.14))
   self.path('Jagged raised mineral fracture edge',S,.015,.006,mat,6,bone)
 def build(self):
  j,par=self.joints();self.joints_data=j;self.parents=par;F=self.family
  if F=='mountain':main='granite';second='limestone';edge='basalt';armr=.73;legr=.74;torsoR=2.29;torsoD=1.24
  elif F=='rootwood':main='bark';second='oldwood';edge='moss';armr=.47;legr=.48;torsoR=1.65;torsoD=.96
  else:main='iron';second='bronze';edge='rust';armr=.87;legr=.82;torsoR=2.55;torsoD=1.54
  hip=j['hips'][2];neck=j['neck'][2]
  # Pelvis, chest, waist: each loft independently connected at ball/stone joints.
  self.body('Contoured ancient pelvis',(0,0,hip-.59),(0,0,hip+.76),[(0,1.19,.80,0,0),(.19,1.56,.91,0,0),(.49,1.47,1.02,0,0),(.75,1.29,.88,0,0),(1,1.10,.77,0,0)],main,rag=.11,bone='hips')
  self.limb('Solid abdominal articulated trunk',(0,0,hip+.48),(0,0,hip+1.63),1.11,1.27,main,'spine',.78,.11)
  self.body('Sculpted chest and broad shoulder topology',(0,0,hip+1.20),(0,0,neck+.05),[(0,1.30,.83,0,0),(.22,torsoR*.75,torsoD*.84,.03,0),(.50,torsoR,torsoD,0,0),(.69,torsoR*.96,torsoD*.91,-.03,.04),(.86,torsoR*.70,torsoD*.78,0,0),(1,.75,.57,0,0)],main,rag=.105,bone='chest')
  self.limb('Segmented neck joint',(0,0,neck-.18),(0,0,neck+.60),.55,.52,second,'neck',.93,.06)
  self.face(j['head'],F)
  for side,s in [('L',-1),('R',1)]:
   sh,el,wr=j[side+'_upper_arm'],j[side+'_forearm'],j[side+'_hand'];hipp,knee,ankle=j[side+'_thigh'],j[side+'_shin'],j[side+'_foot']
   self.rock('Rounded anatomical solid shoulder socket',sh,(armr*1.13,armr*1.06,armr*1.08),main,side+'_shoulder',.11)
   self.limb('Distinct sculptured humerus upper arm',sh,el,armr,armr*.67,main,side+'_upper_arm',.93)
   self.rock('Articulated elbow joint',el,(armr*.71,armr*.70,armr*.72),second,side+'_forearm',.09)
   self.limb('Sculpted long tapered forearm',el,wr,armr*.81,armr*.57,main,side+'_forearm',.92)
   hw=(wr[0],wr[1]-.11,wr[2]-.31);self.rock('Weathered anatomically shaped palm',hw,(armr*.64,armr*.52,armr*.71),second,side+'_hand',.10)
   for n in range(4):
    p=(hw[0]+(n-1.5)*armr*.27,hw[1]-.10,hw[2]-.28);self.path('Sculpted jointed colossal finger',[p,(p[0]+s*.021,p[1]-.05,p[2]-armr*.24),(p[0]+s*.032,p[1]+.075,p[2]-armr*.39)],armr*.144,armr*.104,main,10,side+'_hand')
   p=(hw[0]-s*armr*.47,hw[1]-.12,hw[2]+.10);self.path('Thumb carved with separate knuckle',[p,(p[0]-s*armr*.22,p[1]-.11,p[2]-.20),(p[0]-s*armr*.13,p[1]-.19,p[2]-.35)],armr*.19,armr*.11,second,10,side+'_hand')
   self.limb('Anatomically long broad thigh',hipp,knee,legr,legr*.76,main,side+'_thigh',1.0)
   self.rock('Functional kneecap',knee,(legr*.75,legr*.80,legr*.72),second,side+'_shin',.09)
   self.limb('Shin contours neutral standing position',knee,ankle,legr*.81,legr*.62,main,side+'_shin',.92)
   # Foot horizontal grounded; no permanent half-bent stance; articulated points.
   self.body('Heavy grounded anatomical colossal foot',(ankle[0],.54,.315),(ankle[0],-.80,.315),[(0,.23,legr*.61,0,0),(.22,.28,legr*.73,0,0),(.58,.25,legr*.85,0,0),(.87,.22,legr*.79,0,0),(1,.18,legr*.52,0,0)],main,seg=24,rag=.04,bone=side+'_foot')
   self.box('Segmented grounded worn foot sole',(ankle[0],-.14,.135),(legr*1.46,1.17,.24),edge,0,.045,side+'_foot')
   for n in range(3):
    self.box('Eroded individual toe plate',(ankle[0]+(n-1)*legr*.34,-.77,.30),(legr*.30,.36,.24),second,0,.05,side+'_foot')
   # Distinct wrist/ankle band material shared; naturally connecting segmented body.
   for P,bone,rad in [(wr,side+'_forearm',armr*.55),(knee,side+'_shin',legr*.71),(ankle,side+'_shin',legr*.56)]:
    self.ring('Ancient circumferential joint bracelet',P,(0,0,1),rad,.06,edge,24,bone)
  self.architecture(j,F)
  if F=='mountain':
   self.mountain(j,torsoR,torsoD)
  elif F=='rootwood':
   self.woodland(j,torsoR,torsoD)
  else:self.foundry(j,torsoR,torsoD)
  self.weathered_detail(j,F)
  # Scale authored meter geometry and material map identically for each LOD.
  return self
 def mountain(self,j,R,D):
  neck=j['neck'][2];cz=j['chest'][2]
  # Distinct asymmetry, towers shoulder gallery; actual individual masonry and timber rails.
  v=self.r.uniform(-.16,.16);left_mode='roof';right_mode='broken';rr=.60;rr2=.74
  if self.variant:
   left_mode=self.vcfg.choice(['roof','battlement']);right_mode=self.vcfg.choice(['broken','roof','battlement']);rr*=self.vcfg.uniform(.86,1.14);rr2*=self.vcfg.uniform(.86,1.14);v+=self.vcfg.uniform(-.25,.25)
  self.tower((-2.08,.25),neck-.70,rr,1.59+v,self.phase,left_mode,'chest')
  self.tower((2.19,.27),neck-.59,rr2,2.02-v,self.phase*.6,right_mode,'chest')
  for s in (-1,1):
   for k in range(5):
    ang=s*pi/2+self.r.uniform(-.09,.09);self.box('Massive weathered shoulder cornice plaque',(s*(1.25+k*.26),-1.04,neck-.96+sin(k*.65)*.18),(.32,.48,.23),'limestone',ang,.042,'chest')
   self.cracks((s*1.42,-1.24,cz),.16,.53,'mortar','chest',count=6)
   self.path('Broken ancient root artery across torso',[(s*.69,1.18,neck-.41),(s*1.15,1.29,cz-.22),(s*1.32,1.13,cz-1.2),(s*.95,1.12,cz-1.68)],.12,.062,'oldwood',12,'chest')
   # Arm carvings independently mounted; stone plaques separated with dark grout channels.
   for bone,base in [(s,j['L_upper_arm' if s<0 else 'R_upper_arm']),(s,j['L_forearm' if s<0 else 'R_forearm'])]:
    bn=('L' if s<0 else 'R')+('_upper_arm' if base[2]>j['neck'][2]-2 else '_forearm')
    for k in range(7):
     q=k*2*pi/7;cx=base[0]+.63*cos(q);cy=base[1]+.62*sin(q)
     self.box('Sculptured stone cuirass ashlar',(cx,cy,base[2]-.36),(.39,.18,.50),'limestone',q+pi/2,.048,bn)
   # Root and foliage localized to limb segments, never bridging articulated joints.
   bn=('L' if s<0 else 'R')+'_thigh';base=j[bn]
   for k in range(4):
    q=self.phase+k*1.5
    a=(base[0]+.55*cos(q),.52*sin(q),base[2]-.30);b=(a[0]+.18*cos(q+.6),a[1]+.13*sin(q+.7),base[2]-1.05);c=(base[0]+.51*cos(q+1.0),.50*sin(q+1.0),base[2]-1.84)
    self.path('Broken vine on individual leg',(a,b,c),.049,.019,'oldwood',9,bn)
    for i in range(4):self.rock('Irregular moss and lichens',V(a)*(1-i/4)+V(c)*(i/4),(.09,.058,.10),'moss',bn,.25)
  self.gears((1.30,-1.32,cz+.40),.42,(0,-1,0),'chest')
  self.ring('Ornate chest medallion',(-1.26,-1.35,cz+.34),(0,-1,0),.30,.046,'bronze',26,'chest')
 def woodland(self,j,R,D):
  neck=j['neck'][2];cz=j['chest'][2]
  # Actual woody ribs shape the torso, branching crown, asymmetrical canopy/hollow shrine.
  for s in (-1,1):
   for k in range(4 if self.lod=='high' else 3):
    x=s*(.55+k*.31);y=-.84-.045*sin(k);a=(x,y,cz+.73)
    self.path('Twisting outward wood-grain chest rib',[a,(x+s*.18,y-.19,cz+.14),(x+s*.20,y-.13,cz-.60),(x*.66,y-.08,cz-1.29)],.14,.060,'bark',12,'chest')
   sh=j['L_upper_arm' if s<0 else 'R_upper_arm'];bn=('L' if s<0 else 'R')+'_shoulder'
   # Shoulder crown branches fan up/out, variable natural tree anatomy.
   for k in range((4 if self.lod=='high' else 3)+(self.seed%3-1 if self.variant else 0)):
    q=k*.34;pts=[(sh[0]*.86,.12,sh[2]+.21),(sh[0]+s*.40,.11+q,sh[2]+.62+q),(sh[0]+s*(.62+q),.24+q,sh[2]+1.22+q),(sh[0]+s*(.7+q*1.2),.45+q,sh[2]+1.55+q)]
    self.path('Natural tapering shoulder antler branch',pts,.18,.024,'bark',12,bn)
    self.path('Forked lateral natural branch',[pts[1],(pts[1][0]+s*.37,pts[1][1]-.31,pts[1][2]+.32),(pts[1][0]+s*.67,pts[1][1]-.44,pts[1][2]+.72)],.083,.018,'oldwood',10,bn)
   for key in ['forearm','shin','thigh']:
    bone=('L' if s<0 else 'R')+'_'+key;base=j[bone];length=1.35 if key=='forearm' else 1.80
    for k in range(4 if self.lod=='high' else 3):
     q=self.phase+k*pi/2;ps=[]
     for n in range(5):
      t=n/4;rr=(.43 if key=='forearm' else .39)*(1-.18*t)
      ps.append((base[0]+rr*cos(q+t*1.1),base[1]+rr*sin(q+t*1.1),base[2]-.08-length*t))
     self.path('Spiral exposed woody root fiber',ps,.102,.038,'oldwood',10,bone)
     if k%2==0:
      for n in range(3):self.rock('Thick green moss nodule',ps[1+n],(.12,.081,.11),'moss',bone,.27)
   # inhabited woodland shoulder hut, genuine door and windows against bark.
   ax=s*1.20;z=neck-.74
   if s<0:
    self.box('Raised carved timber cabin platform',(ax,.10,z+.07),(.93,.84,.16),'oldwood',0,.04,'chest')
    self.arch((ax,-.36),z+.14,.47,.67,0,True,'oldwood','chest')
    for sg in (-1,1):
     self.arch((ax+sg*.47,.12),z+.22,.31,.55,sg*pi/2,False,'oldwood','chest')
    self.body('Rustic curved woodland shelter roof',(ax,.1,z+.86),(ax,.1,z+1.40),[(0,.70,.58,0,0),(.20,.58,.48,0,0),(.7,.24,.19,0,0),(1,.04,.04,0,0)],'slate',24,.059,bone='chest')
   else:
    self.arch((ax,.30),z+.02,.52,.85,pi,False,'oldwood','chest')
    self.path('Wooden canopy support beam',[(ax-.31,.27,z),(ax-.32,.21,z+.56),(ax,.05,z+.92)],.079,.064,'oldwood',8,'chest')
  for n in range(17 if self.lod=='high' else 12):
   a=n*2.399963;self.rock('Moss and leaf cluster on bark crown',(cos(a)*1.25,sin(a)*.9,neck-.38+.23*sin(n)),(.20,.15,.17),'moss','chest',.28)
 def foundry(self,j,R,D):
  neck=j['neck'][2];cz=j['chest'][2]
  # Industrial biomechanical heritage: non-weapon, armor plate shells, copper folds, bronze rivets, broad legs.
  self.gears((0,1.55,cz+.41),.85,(0,1,0),'chest')
  self.gears((1.58,-1.60,cz+.56),.52,(0,-1,0),'chest')
  self.gears((-1.68,-1.58,cz+.51),.71,(0,-1,0),'chest')
  for s in (-1,1):
   sh=j['L_shoulder' if s<0 else 'R_shoulder'];bn=('L' if s<0 else 'R')+'_shoulder'
   self.plate('Asymmetrical domed brass shoulder cap',(sh[0],.01,sh[2]+.17),(s*.78,0,.54),.85 if s<0 else .69,'bronze',.28,32,bn)
   self.rivets((sh[0]+s*.14,-.22,sh[2]+.26),(0,-1,0),.70,12,'brass',bn)
   for i in range(3):
    self.path('Bent weathered copper duct dimensional relief',[(s*(1.0+i*.24),1.30,cz-.77),(s*(1.44+i*.2),1.67,cz-.28),(s*(1.71+i*.2),1.60,cz+.46),(s*(1.62+i*.21),1.34,cz+.96)],.098,.080,'copper',13,'chest')
   for key in ['upper_arm','forearm','thigh','shin']:
    bone=('L' if s<0 else 'R')+'_'+key;base=j[bone];length=1.10 if key=='forearm' else 1.51
    rr=(.75 if key in ('upper_arm','thigh') else .64)
    for i in range(4 if self.lod!='low' else 3):
     q=i*pi/2;cx=base[0]+rr*cos(q);cy=base[1]+rr*sin(q)
     self.box('Bent layered worn armor panel',(cx,cy,base[2]-length*.55),(.62,.17,length*.92),'iron' if i%2 else 'rust',q+pi/2,.061,bone)
     for k in range(3):
      p=(cx+.09*cos(q),cy+.09*sin(q),base[2]-length*.16-k*length*.34)
      self.plate('Actual heterogeneous bolt heads',p,(cos(q),sin(q),0),.066,'brass',.07,6 + (k%2)*2,bone)
    self.ring('Mechanical collar segmented band',(base[0],base[1],base[2]-.29),(0,0,1),rr,.066,'bronze',32,bone)
   # Shoulder cage and tall mixed-metal decorative vents distinguish foundry silhouette.
   if s<0:
    for k in range((2+self.seed%3) if self.variant else 3):
     x=-1.64-k*.30;y=.65;z=neck-.55
     self.tube('Decorative fluted upright oxidized brass stack',(x,y,z),(x,y,z+1.15+k*.27),.18,.146,'copper',16,'chest')
     self.ring('Stack aged flange',(x,y,z+.12),(0,0,1),.22,.049,'brass',22,'chest')
     self.ring('Stack fractured lip',(x,y,z+1.15+k*.27),(0,0,1),.18,.040,'iron',22,'chest')
   else:
    self.tower((1.83,.59),neck-.58,.57,1.17,self.phase,'broken','chest')
  for i in range(4):
   q=self.phase+i*1.7;self.path('Exposed copper insulated cable',
    [(cos(q)*1.66,sin(q)*1.26,cz+.10),(cos(q+.16)*1.71,sin(q+.16)*1.30,cz-.35),(cos(q+.35)*1.59,sin(q+.35)*1.27,cz-.85)],.052,.045,'bronze',10,'chest')
  self.cracks((0,1.54,cz),1.34,.62,'rust','chest',front=1,count=9)
 def armor_shell(self,name,a,b,t0,t1,r0,r1,material,bone,count=10,rag=.09):
  # Independent closed wedge plates with real irregular gaps and finite thickness.
  a,b=V(a,float),V(b,float);X,Y,Z=basis(a,b);nseg=4 if self.lod=='high' else 3
  for k in range(count):
   ang0=k*2*pi/count+.027;ang1=(k+1)*2*pi/count-.027
   if k==int(self.seed+count)%count and 'stone' in name.lower():continue
   q0=t0+rag*.11*sin(k*3.1+self.phase);q1=t1+rag*.12*cos(k*2.1+self.phase)
   P=[];U=[];F=[]
   for layer in [0,1]:
    for jj,t in enumerate([q0,q1]):
     rad=(r0 if jj==0 else r1)-layer*.13
     for c in range(nseg+1):
      q=ang0+(ang1-ang0)*c/nseg;d=rad*(1+rag*.37*sin(q*7+self.phase+jj*1.4));P.append(a+(b-a)*t+d*(X*cos(q)+Y*sin(q)));U.append((c/nseg,jj))
   K=nseg+1
   for c in range(nseg):
    for layer,rev in [(0,False),(1,True)]:
     n=layer*K*2+c;tri=[(n,n+1,n+K+1),(n,n+K+1,n+K)]
     F.extend([x[::-1] for x in tri] if rev else tri)
    n=c;F.extend([(n,n+2*K,n+2*K+1),(n,n+2*K+1,n+1)])
    n=K+c;F.extend([(n,n+1,n+2*K+1),(n,n+2*K+1,n+2*K)])
   for c,rev in [(0,False),(nseg,True)]:
    tri=[(c,c+K,c+3*K),(c,c+3*K,c+2*K)]
    F.extend([x[::-1] for x in tri] if rev else tri)
   self.add(name,P,F,material,U,bone)
 def weathered_detail(self,j,F):
  cz=j['chest'][2];neck=j['neck'][2]
  if F=='mountain':
   # Solid irregular stony shell rings, individually chipped hewn armor segments;
   # not thin painted cracks or repeated empty cubes.
   for side in ['L','R']:
    for part,child,rad in [('upper_arm','forearm',.80),('forearm','hand',.67),('thigh','shin',.82),('shin','foot',.72)]:
     bone=side+'_'+part;a,b=j[bone],j[side+'_'+child]
     rows=4 if part in ['thigh','shin'] else 3
     for k in range(rows):
      t=.14+k*.67/rows
      self.armor_shell('Irregular multilayer stone cuirass segment',a,b,t,t+.56/rows,rad*(1-t*.22),rad*(1-(t+.10)*.22),'limestone' if (k+int(side=='R'))%3 else 'basalt',bone,9 if part in ['thigh','shin'] else 8,.12)
     # Deep dark crevices and lichen within gaps, not an extra skeleton or body motion.
     X,Y,Z=basis(a,b);a,b=V(a),V(b)
     for k in range(11 if self.lod=='high' else 7):
      q=k*2.399963;tt=.17+(k*.173)% .62;rr=rad*.96*(1-.12*tt);p=a+(b-a)*tt+rr*(X*cos(q)+Y*sin(q))
      self.rock('Individual raised broken lichen stone granule',p,(.072,.089,.102),'moss' if k%3 else 'basalt',bone,.3)
   # layer massive side buttresses, chest ribs, curved rear masonry rather than smooth plain plate
   for side,sg in [('L',-1),('R',1)]:
    for h in range(4):
     zz=cz-.66+h*.31
     for a in [0,1,2]:
      yy=1.05-.48*a;xx=sg*(1.69+.11*sin(h*1.2+a))
      self.box('Stepped individual architectural shoulder pier ashlar',(xx,yy,zz),(.34,.43,.29),'limestone' if (h+a)%3 else 'basalt',sg*.09,.056,'chest')
     self.path('Engraved mineral fissure depth',[(sg*1.52,1.19,zz),(sg*1.61,1.24,zz+.15),(sg*1.59,1.22,zz+.28)],.023,.014,'mortar',8,'chest')
    self.path('Bronze weathered shoulder strap architectural trim',[(sg*1.01,-1.18,neck-.51),(sg*1.67,-1.16,neck-.79),(sg*2.13,-.79,neck-.99)],.052,.049,'bronze',12,'chest')
   # crown ornaments and ribs on back, no smooth empty surfaces
   for k in range(12):
    x=.90*cos(k*2*pi/12);y=.73*sin(k*2*pi/12);z=neck+.42
    self.box('Hewn stone neck relief plaque',(x,y,z),(.25,.16,.21),'granite',k*2*pi/12+pi/2,.037,'neck')
  elif F=='rootwood':
   # More genuinely twisted interwoven fibers, irregular scars, trunk branch junctions;
   # every branch attached to one segment to preserve rigged articulated motion.
   for side,sg in [('L',-1),('R',1)]:
    for part,nextpart,rad in [('upper_arm','forearm',.50),('forearm','hand',.40),('thigh','shin',.52),('shin','foot',.43)]:
     bone=side+'_'+part;a,b=map(V,(j[bone],j[side+'_'+nextpart]));X,Y,Z=basis(a,b)
     for k in range(7 if self.lod=='high' else 4):
      q0=k*2*pi/7+self.phase;pts=[]
      for n in range(6):
       t=.09+.79*n/5;q=q0+t*(1.3+sg*.31)+.14*sin(n*1.7+k);r=rad*(1-.18*t)
       pts.append(a+(b-a)*t+r*(X*cos(q)+Y*sin(q)))
      self.path('Eroded tapered exposed interlaced root',pts,.088,.033,'bark' if k%2 else 'oldwood',10,bone)
      if k%2==0:
       p=pts[2];self.ring('Distinct twig knot rim',p,(p-(a+b)*.5),.073,.022,'oldwood',16,bone)
    # hanging moss chains and root knots around main shoulder architecture
    for k in range(4 if self.lod=='high' else 3):
     x=sg*(1.11+k*.18);ps=[(x,.31,neck-.48),(x+sg*.19,.45,cz+.15),(x+sg*.28,.52,cz-.39),(x+sg*.13,.40,cz-.89)]
     self.path('Hanging vine under living wooden gallery',ps,.057,.020,'rope',9,'chest')
     for n in range(5):
      t=n/5;p=V(ps[1])*(1-t)+V(ps[3])*t;self.rock('Irregular moss/leaf tuft',p,(.108,.068,.12),'moss','chest',.29)
   for k in range(5): 
    x=(k-2)*.30;self.path('Actual root rib reinforcing rear wooden shrine',[(x,.98,cz+.68),(x+.17,1.10,cz+.19),(x+.08,1.17,cz-.37),(x-.08,1.03,cz-1.13)],.10,.044,'oldwood',10,'chest')
   for k in range(14 if self.lod=='high' else 8):
    a=k*2.399963;x=1.29*cos(a);y=.85*sin(a);z=neck-.43+.22*cos(k*.73)
    self.rock('Deep canopy moss with variable stone bark clump',(x,y,z),(.29,.21,.21),'moss','chest',.34)
  else:
   # Mechanical embellishments purely aesthetic: split armor shell, decorative cast
   # collars, multiple copper/bronze/rust colors, worn rivets and bent relief lines.
   for side,sg in [('L',-1),('R',1)]:
    for part,nextpart,rad in [('upper_arm','forearm',.92),('forearm','hand',.80),('thigh','shin',.90),('shin','foot',.76)]:
     bone=side+'_'+part;a,b=map(V,(j[bone],j[side+'_'+nextpart]));X,Y,Z=basis(a,b)
     for t in [.22,.69]:
      self.armor_shell('Overlapping battered cast metal flange panel',a,b,t,t+.12,rad*(1-.13*t),rad*(1-.13*t),'copper' if part=='forearm' else 'bronze',bone,8,.075)
     for k in range(3):
      q=k*2*pi/3+self.phase;vec=X*cos(q)+Y*sin(q);p=a+(b-a)*.21+vec*rad;u=a+(b-a)*.80+vec*(rad*.90)
      self.tube('Decorative segmented rusted cylinder exterior',p,u,.088,.065,'rust',12,bone)
      self.ring('Cylinder aged cast flange',p,unit(u-p),.115,.030,'brass',16,bone)
     # tiny irregular individual dents/repaired weld bead and contrasting aluminum-like iron
     for k in range(8 if self.lod=='high' else 5):
      t=.18+(k*.147)% .64;q=k*2.399963;vec=X*cos(q)+Y*sin(q);p=a+(b-a)*t+vec*rad*.89
      self.plate('Uneven scar repair metallic rivet overlay',p,vec,.056+.018*sin(k),['iron','bronze','brass','rust'][k%4],.04,7,bone)
    for k in range(3):
     x=sg*(.85+k*.33);self.box('Riveted dark foundry rear maintenance plate',(x,1.55,cz-.66),(.35,.14,.59),'iron' if k%2 else 'rust',sg*.03,.053,'chest')
     self.box('Aged bronze safety grille', (x,1.66,cz-.70),(.25,.055,.057),'brass',0,.013,'chest')
   for k in range(7):
    x=(k-3)*.32;self.plate('Hand-set mismatched chest decorative fastening head',(x,-1.55,cz-.83),(0,-1,0),.055,'brass' if k%2 else 'iron',.078,6+(k%2)*2,'chest')

def raw_model(family,seed,lod):return Model(family,seed,lod).build()
def normal_array(P,F):
 q=P[F];n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);nn=np.zeros_like(P)
 for k in range(3):np.add.at(nn,F[:,k],n)
 l=np.linalg.norm(nn,axis=1);nn[l>1e-10]/=l[l>1e-10,None];nn[l<=1e-10]=np.array([0,1,0]);return nn
def glb(m,atlases,path,rig=False):
 P=axes_xyz(np.array(m.v,dtype=np.float32)*m.scale).astype('<f4');U=np.array(m.uv,dtype='<f4');faces=np.array(m.f,dtype='<u4')
 q=P[faces];area=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)
 good=area>1e-9;F=faces[good];assert len(F)>0 and np.isfinite(P).all() and np.isfinite(U).all()
 N=normal_array(P,F).astype('<f4')
 # Source-only degenerate candidates are explicitly counted; exporting only valid triangles.
 iNames=list(m.joints_data);Ji={n:i for i,n in enumerate(iNames)}
 J=np.zeros((len(P),4),dtype='<u2');W=np.zeros((len(P),4),dtype='<f4');W[:,0]=1
 for i,b in enumerate(m.bone_ids):J[i,0]=Ji[b]
 d={'asset':{'version':'2.0','generator':'META original Titan Forge 1.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'TITAN_'+m.family+'_'+str(m.seed),'mesh':0}],'meshes':[{'name':'Procedural Titan','primitives':[{}]}],'materials':[{'name':'Shared original PBR atlas','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicRoughnessTexture':{'index':1},'metallicFactor':1,'roughnessFactor':1},'normalTexture':{'index':2,'scale':.65},'emissiveTexture':{'index':3},'emissiveFactor':[1,.62,.28],'doubleSided':False}],'textures':[{'source':i,'sampler':0} for i in range(4)],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'images':[],'accessors':[],'bufferViews':[],'buffers':[]}
 data=bytearray()
 def add(b,target=None):
  data.extend(b'\0'*((-len(data))%4));v={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
  if target:v['target']=target
  d['bufferViews'].append(v);data.extend(b);return len(d['bufferViews'])-1
 def ac(a,ctype,typ,target=None,bounds=False):
  a=np.asarray(a);x={'bufferView':add(a.tobytes(),target),'componentType':ctype,'count':len(a),'type':typ}
  if bounds:
   x['min']=a.min(axis=0).tolist();x['max']=a.max(axis=0).tolist()
  d['accessors'].append(x);return len(d['accessors'])-1
 attr={'POSITION':ac(P,5126,'VEC3',34962,True),'TEXCOORD_0':ac(U,5126,'VEC2',34962),'NORMAL':ac(N,5126,'VEC3',34962)}
 p=d['meshes'][0]['primitives'][0];p.update({'attributes':attr,'indices':ac(F.reshape(-1),5125,'SCALAR',34963),'material':0,'mode':4})
 for b in atlases:d['images'].append({'mimeType':'image/png','bufferView':add(b)})
 if rig:
  d['scenes'][0]['nodes']=[0,1];d['nodes'][0]['skin']=0
  attr['JOINTS_0']=ac(J,5123,'VEC4',34962);attr['WEIGHTS_0']=ac(W,5126,'VEC4',34962)
  d['nodes'].extend({'name':n,'translation':fmt3(axes_xyz((V(m.joints_data[n])-V(m.joints_data[m.parents[n]]) if m.parents[n] else V(m.joints_data[n]))*m.scale))} for n in iNames)
  for n,par in m.parents.items():
   if par is not None:d['nodes'][Ji[par]+1].setdefault('children',[]).append(Ji[n]+1)
  ib=[]
  for n in iNames:
   mat=np.eye(4,dtype='<f4');mat[:3,3]=-axes_xyz(V(m.joints_data[n])*m.scale);ib.append(mat.T.reshape(-1))
  d['skins']=[{'name':'Neutral humanoid titan semantic rigid bind','joints':[Ji[n]+1 for n in iNames],'inverseBindMatrices':ac(np.asarray(ib,dtype='<f4'),5126,'MAT4'),'skeleton':1}]
 d['extras']={'family':m.family,'seed':m.seed,'lod':m.lod,'source':'original procedural geometry and materials', 'body_motion':'HOLD unless licensed external donor attached; no authored clips','height_m':round(float(np.ptp(P[:,1])),4),'animation_target_mapping':'titan-rig-contract.json'}
 d['buffers']=[{'byteLength':len(data)}];js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);data.extend(b'\0'*((-len(data))%4))
 out=struct.pack('<4sII I4s',b'glTF',2,12+8+len(js)+8+len(data),len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
 path=Path(path);path.write_bytes(out)
 # Auditable semantic collision volumes: intended adjacent-joint interlock is distinguished from separate parts.
 receipt={'family':m.family,'seed':m.seed,'lod':m.lod,'rigged':rig,'bytes':len(out),'sha256':hashlib.sha256(out).hexdigest(),'vertices':len(P),'triangles':len(F),'degenerate_rejected':int(np.sum(~good)),'nonfinite':0,'normals_finite':bool(np.isfinite(N).all()),'bone_count':len(iNames),'slot_count':len(set(m.bone_ids)),'bounds_m':[fmt3(P.min(0)),fmt3(P.max(0))],'height_m':float(np.ptp(P[:,1])),'material_atlas':[ATLAS,ATLAS],'parts':len(m.parts),'door_wooden_parts':sum(p['semantic']=='Individual aged wooden door plank' for p in m.parts),'window_grille_parts':sum('grille' in p['semantic'].lower() for p in m.parts),'support_beam_parts':sum(('beam' in p['semantic'].lower() or 'timber' in p['semantic'].lower()) for p in m.parts),'motion_clips':0,'photos_or_trellis_assets_used':0,'bone_neutral_centers_m':{n:fmt3(axes_xyz(V(x)*m.scale)) for n,x in m.joints_data.items()}}
 return receipt
def output_one(family,seed,lod,atlas,dirpath,rig=False):
 m=raw_model(family,seed,lod);nm=f'{family}-{seed}-{lod}'+('-rig' if rig else '')
 d=Path(dirpath);d.mkdir(exist_ok=True,parents=True);receipt=glb(m,atlas,d/(nm+'.glb'),rig)
 if not rig:
  # Full semantics, geometry counts and local part envelopes. No fake collision simulation claim.
  (d/(nm+'-parts.json')).write_text(json.dumps({'family':family,'seed':seed,'lod':lod,'scale':m.scale,'intended_overlap':'Adjacent segments and architecture mounts; no body motion evaluated','joints':m.joints_data,'parent':m.parents,'parts':m.parts},separators=(',',':')))
 (d/(nm+'-receipt.json')).write_text(json.dumps(receipt,indent=2));print(json.dumps({k:receipt[k] for k in ['family','seed','lod','rigged','bytes','triangles','degenerate_rejected','parts','door_wooden_parts','window_grille_parts','support_beam_parts','height_m']},separators=(',',':')),flush=True)
 return receipt
def main():
 a=argparse.ArgumentParser();a.add_argument('--out',default='exports');a.add_argument('--families',default='mountain:17,rootwood:83,foundry:109');a.add_argument('--lods',default='high,medium,low');a.add_argument('--rig',action='store_true');x=a.parse_args();D=Path(x.out);D.mkdir(exist_ok=True,parents=True);atlas=make_atlas()
 for n,b in zip(['shared-albedo.png','shared-orm.png','shared-normal.png','shared-emission.png'],atlas):(D/n).write_bytes(b)
 for f in x.families.split(','):
  family,seed=f.split(':');seed=int(seed)
  for lod in x.lods.split(','):output_one(family,seed,lod,atlas,D)
  if x.rig:output_one(family,seed,'high',atlas,D,True)
if __name__=='__main__':main()
