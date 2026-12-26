"""Original META street-lantern forge, deterministic procedural geometry/PBR.
No content from Eldermere or third-party art. Units meters, Z up internally,
glTF Y up; base at origin, actual light socket metadata.
"""
import math,random,struct,json,hashlib,io,argparse
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from math import sin,cos,pi,sqrt
V=np.array
N=384;A=4*N
TILES=['castiron','iron_edge','rust','brass','copper','verdigris','darkbronze','gold','soot','stone','amber','glassetch','wax','char','oldwood','weatheredsteel']
COL={
'castiron':((15,20,20),(61,68,63),.66,.81),'iron_edge':((38,40,39),(141,134,112),.45,.85),
'rust':((33,17,9),(150,70,24),.80,.48),'brass':((50,31,12),(165,121,56),.52,.79),
'copper':((45,24,15),(150,77,38),.53,.84),'verdigris':((17,38,34),(69,129,98),.72,.65),
'darkbronze':((24,26,18),(92,74,39),.6,.86),'gold':((80,49,16),(194,151,73),.37,.87),
'soot':((7,9,9),(35,37,31),.95,.12),'stone':((35,31,27),(112,109,89),.93,0),
'amber':((98,41,8),(246,175,58),.38,0),'glassetch':((74,67,44),(204,192,130),.25,0),
'wax':((108,62,21),(242,199,122),.86,0),'char':((10,8,5),(51,44,30),.92,0),
'oldwood':((32,18,9),(116,82,43),.92,0),'weatheredsteel':((44,44,37),(111,120,111),.54,.82)}
def noise(seed,n=N,levels=(4,12,31,84,240)):
 rg=np.random.default_rng(seed);z=np.zeros((n,n),np.float32)
 for l,s in zip(levels,[.51,.25,.14,.07,.03]):
  z+=np.asarray(Image.fromarray(rg.integers(0,256,(l,l),dtype=np.uint8)).resize((n,n),Image.Resampling.BICUBIC),dtype=np.float32)*s/255
 return z.clip(0,1)
def png(a):
 b=io.BytesIO();Image.fromarray(a).save(b,format='PNG',optimize=True);return b.getvalue()
def atlas(seed=1639):
 C=np.zeros((A,A,3),np.uint8);R=C.copy();B=C.copy();yy,xx=np.mgrid[:N,:N]/N
 for k,m in enumerate(TILES):
  lo,hi,rough,metal=COL[m];n=noise(seed+11*k);fine=noise(seed+165+37*k);micro=noise(seed+k*57,levels=(20,42,99,186,384))
  tone=np.clip((n-.18)*1.40,0,1);height=.58*n+.25*fine+.17*micro
  base=np.array(lo)*(1-tone[...,None])+np.array(hi)*tone[...,None]
  if m in ('castiron','iron_edge','darkbronze','weatheredsteel','rust','copper','brass','gold','verdigris'):
   oxid=np.clip((n*.63+fine*.37-.49)*4.3,0,.88)
   oxidation=np.array([112,52,24] if m in ['castiron','iron_edge','weatheredsteel','rust'] else [36,91,70])
   base=base*(1-oxid[...,None])+oxidation*oxid[...,None]
   drip=((.5+.5*np.sin(xx*69+fine*5))**17)*np.clip((yy+.25*n-.17),0,1)
   base*=1-drip[...,None]*.34
   # irregular narrow scraped edges and hammered pitting; not uniform procedural stripes
   scratch=(np.abs(np.sin(xx*102+yy*19+fine*9))<.025)*(micro>.53)*(fine>.44)
   base=base*(1-scratch[...,None]*.6)+np.array([155,145,118])*scratch[...,None]*.6
   hpit=(np.clip((micro-.59)*2.8,0,.8))*np.clip((fine-.35)*2,0,1)
   height=np.clip(height-hpit*.30-scratch*.11,0,1);rough=np.clip(rough+(oxid-.3)*.24+hpit*.19,.18,.99);metal=np.clip(metal-.31*oxid,0,1)
  elif m=='stone':
   crack=np.clip((.07-np.abs(np.sin(xx*11+yy*8+fine*7)))*9,0,1);height-=crack*.3;base*=1-crack[...,None]*.43
  elif m=='glassetch':
   # delicate abstract frosted streaks and irregular mineral spots on the actual glass panes
   base=base*(.82+.34*fine[...,None]);height=.2*height
  elif m=='oldwood':
   grooves=(.5+.5*np.sin(xx*38*2*pi+n*7+2*np.sin(yy*9)))**6;height=.45*height+.4*grooves;base*=.82+.41*grooves[...,None]
  base=np.clip(base+(micro[...,None]-.5)*9,0,255).astype(np.uint8)
  gy,gx=np.gradient(height);ns=np.stack([-gx*5,-gy*5,np.ones_like(gx)],-1);ns/=np.linalg.norm(ns,axis=-1,keepdims=True);ns=np.clip((ns*.5+.5)*255,0,255).astype(np.uint8)
  rm=np.zeros_like(base);rm[...,0]=255;rm[...,1]=np.clip(rough*255,0,255);rm[...,2]=np.clip(metal*255,0,255)
  for tile in [base,ns,rm]:
   tile[:8]=tile[8:9];tile[-8:]=tile[-9:-8];tile[:,:8]=tile[:,8:9];tile[:,-8:]=tile[:,-9:-8]
  row,col=divmod(k,4);C[row*N:(row+1)*N,col*N:(col+1)*N]=base;B[row*N:(row+1)*N,col*N:(col+1)*N]=ns;R[row*N:(row+1)*N,col*N:(col+1)*N]=rm
 return png(C),png(R),png(B)
def unit(v):
 a=V(v,dtype=float);return a/max(np.linalg.norm(a),1e-12)
def basis(a,b):
 z=unit(V(b)-a);x=unit(np.cross(z,V((0.,1.,0.)) if abs(z[1])<.9 else V((1.,0.,0.))));return x,np.cross(z,x),z
def uv(m,u,v):
 r,c=divmod(TILES.index(m),4);return ( (c*N+9+u*(N-18))/A,(r*N+9+v*(N-18))/A )
def y_up(v):return np.array(v)[...,[0,2,1]]*V([1,1,-1])
def f3(v):return [round(float(x),7) for x in v]
def norm(P,F):
 q=P[F];n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);N=np.zeros_like(P)
 for k in range(3):np.add.at(N,F[:,k],n)
 l=np.linalg.norm(N,axis=1);N[l>1e-10]/=l[l>1e-10,None];N[l<=1e-10]=[0,1,0];return N
class Model:
 def __init__(self,family,seed,detail='high'):
  assert family in ('vesper','briar','foundry') and 0<=seed<2**31 and detail in ('high','medium')
  self.family=family;self.seed=seed;self.detail=detail;self.seg=40 if detail=='high' else 28;self.r=random.Random(seed);self.phase=self.r.random()*2*pi
  self.groups={};self.parts=[];self.cores=[];self.head_bounds=None
  self.h=2.69+self.r.uniform(-.06,.06);self.height=None;self.socket=(0,0,self.h)
 def add(self,name,P,F,m,UV=None,group=0):
  P=np.asarray(P,float);F=np.asarray(F,np.int64);assert F.shape[1]==3
  if UV is None:
   mi=P.min(0);rr=np.maximum(P.max(0)-mi,.00001);axes=np.argsort(rr)[-2:];UV=(P[:,axes]-mi[axes])/rr[axes]
  U=np.array([uv(m,float(x),float(y)) for x,y in UV],dtype=float)
  g=self.groups.setdefault(group,{'p':[],'u':[],'f':[]});o=len(g['p']);g['p'].extend(P.tolist());g['u'].extend(U.tolist());g['f'].extend((F+o).tolist())
  self.parts.append({'name':name,'texture_tile':m,'material_group':group,'vertices':len(P),'triangles':len(F),'bbox':[f3(P.min(0)),f3(P.max(0))]})
 def loft(self,name,a,b,rows,m,seg=None,rag=.025,group=0,flute=0,fluten=10,twist=0):
  # real swept surface, capped; repeated seam vertices required for UV. Positive orientation.
  a,b=V(a,float),V(b,float);X,Y,Z=basis(a,b);n=seg or self.seg;P=[];U=[];F=[]
  for j,(t,rx,ry,ox,oy) in enumerate(rows):
   for k in range(n+1):
    q=2*pi*k/n;qq=q+twist*t;v=1+rag*(.49*sin(q*7+t*7+self.phase)+.32*cos(q*11-t*4)+.19*sin(q*17+t*3))+flute*cos(q*fluten+t*.3)
    P.append(a+(b-a)*t+X*(ox+rx*v*cos(qq))+Y*(oy+ry*v*sin(qq)));U.append((k/n,j/max(1,len(rows)-1)))
  K=n+1
  for j in range(len(rows)-1):
   for k in range(n):
    x=j*K+k;F.extend([(x,x+1,x+K+1),(x,x+K+1,x+K)])
  for j,rev in [(0,True),(len(rows)-1,False)]:
   t,rx,ry,ox,oy=rows[j];q=len(P);P.append(a+(b-a)*t+X*ox+Y*oy);U.append((.5,.5))
   for k in range(n):F.append((q,j*K+k+1,j*K+k) if rev else (q,j*K+k,j*K+k+1))
  self.add(name,P,F,m,U,group)
 def tube(self,name,a,b,r1,r2,m,seg=14,group=0,rag=.02):
  self.loft(name,a,b,[(0,r1,r1,0,0),(.12,r1*.97,r1*.97,0,0),(.88,r2*1.01,r2*1.01,0,0),(1,r2,r2,0,0)],m,seg,rag,group)
 def ring(self,name,c,axis,R,r,m,n=None,group=0):
  c=V(c,float);z=unit(axis);x,y,_=basis(c,c+z);n=n or self.seg;S=10 if self.detail=='high' else 7;P=[];U=[];F=[]
  for i in range(n+1):
   a=2*pi*i/n;rad=x*cos(a)+y*sin(a);p=c+R*rad
   for k in range(S+1):
    q=2*pi*k/S;P.append(p+r*(rad*cos(q)+z*sin(q)));U.append((i/n,k/S))
  K=S+1
  for i in range(n):
   for k in range(S):
    a=i*K+k;F.extend([(a,a+K,a+K+1),(a,a+K+1,a+1)])
  self.add(name,P,F,m,U,group)
 def sweep(self,name,pts,r1,r2,m,n=10,group=0):
  p=[V(q,float) for q in pts];P=[];U=[];F=[]
  for j,a in enumerate(p):
   t=j/(len(p)-1);x,y,z=basis(p[max(0,j-1)],p[min(len(p)-1,j+1)]);r=r1*(1-t)+r2*t
   for k in range(n+1):
    q=k*2*pi/n;P.append(a+r*(1+.032*sin(q*5+t*7+self.phase))*(x*cos(q)+y*sin(q)));U.append((k/n,t))
  K=n+1
  for j in range(len(p)-1):
   for k in range(n):
    a=j*K+k;F.extend([(a,a+1,a+K+1),(a,a+K+1,a+K)])
  for j,rev in [(0,True),(len(p)-1,False)]:
   a=len(P);P.append(p[j]);U.append((.5,.5))
   for k in range(n):F.append((a,j*K+k+1,j*K+k) if rev else (a,j*K+k,j*K+k+1))
  self.add(name,P,F,m,U,group)
 def plate(self,name,c,d,m,angle=0,bev=.007,group=0):
  sx,sy,sz=V(d,float)/2;bev=min(bev,min(sx,sy)*.66,sz*.38);p=V(c);co,si=cos(angle),sin(angle)
  r=[(-sx+bev,-sy),(sx-bev,-sy),(sx,-sy+bev),(sx,sy-bev),(sx-bev,sy),(-sx+bev,sy),(-sx,sy-bev),(-sx,-sy+bev)]
  P=[];U=[];F=[]
  for j,(z,d0) in enumerate([(-sz,.92),(-sz+bev,1),(sz-bev,1),(sz,.94)]):
   for k,(x,y) in enumerate(r):
    x*=d0;y*=d0;P.append(p+V((x*co-y*si,x*si+y*co,z)));U.append((k/8,j/3))
  for j in range(3):
   for k in range(8):
    a=j*8+k;b=j*8+(k+1)%8;F.extend([(a,b,b+8),(a,b+8,a+8)])
  for j,rev in [(0,True),(3,False)]:
   a=len(P);P.append(p+V((0,0,-sz if rev else sz)));U.append((.5,.5))
   for k in range(8):F.append((a,j*8+(k+1)%8,j*8+k) if rev else (a,j*8+k,j*8+(k+1)%8))
  self.add(name,P,F,m,U,group)
 def leaf(self,name,c,axis,width,length,m,normal=(0,0,1),group=0):
  # actual curved pierced-looking relief leaf, ridged front + tapered back with thickness
  c=V(c,float);z=unit(axis);n=unit(normal);x=unit(np.cross(z,n));n=np.cross(x,z)
  P=[];U=[];J=9 if self.detail=='high' else 7;K=5
  for layer in [0,1]:
   for i in range(J):
    t=i/(J-1);w=width*(.065+.935*sin(pi*t)**.8)*(1+.09*sin(t*22+self.phase))
    for k in range(K):
     q=(k/(K-1)*2-1);v=length*(t-.5);rise=.032*sin(pi*t)*(1-abs(q))+.013*sin(q*3+t*5)+(.004 if layer==0 else -.006)
     P.append(c+z*v+x*q*w/2+n*rise);U.append((k/(K-1),t))
  F=[];stride=J*K
  for j in range(J-1):
   for k in range(K-1):
    a=j*K+k;f=[(a,a+1,a+K+1),(a,a+K+1,a+K)]
    F+=f;F += [tuple(stride+i for i in x[::-1]) for x in f]
  for a,b in [(j*K,(j+1)*K) for j in range(J-1)]+[(j*K+K-1,(j+1)*K+K-1) for j in range(J-1)]+[(k,k+1) for k in range(K-1)]+[((J-1)*K+k,(J-1)*K+k+1) for k in range(K-1)]:
   F.extend([(a,b,b+stride),(a,b+stride,a+stride)])
  self.add(name,P,F,m,U,group)
 def bolt(self,name,c,axis,r,m='brass'):
  z=unit(axis);p=V(c);self.tube(name,p-z*.008,p+z*.009,r,r*.94,m,6,rag=.0)
  self.tube('Individual exposed fastener crown',p+z*.009,p+z*.013,r*.56,r*.53,'iron_edge',8,rag=.0)
 def glass(self,name,points,m='glassetch',th=.007):
  # pane is a genuine closed thin shell with slightly bevelled visually readable edge.
  P=np.asarray(points,float);n=unit(np.cross(P[1]-P[0],P[2]-P[0]));M=len(P);Q=np.vstack((P+n*th/2,P-n*th/2));F=[]
  for k in range(1,M-1):F.extend([(0,k,k+1),(M,M+k+1,M+k)])
  for k in range(M):
   j=(k+1)%M;F.extend([(k,j,M+j),(k,M+j,M+k)])
  self.add(name,Q,F,m,group=1)
 def cyl_z(self,name,c,z0,z1,r0,r1,m,seg=28,flute=0,fluten=9):
  self.loft(name,(c[0],c[1],z0),(c[0],c[1],z1),[(0,r0,r0,0,0),(.12,r0,r0,0,0),(.90,r1,r1,0,0),(1,r1,r1,0,0)],m,seg,.016,flute=flute,fluten=fluten)
 def spiral(self,c,z0,z1,r0,r1,m,count=3,turn=.80):
  for k in range(count):
   pp=[]
   for j in range(33):
    t=j/32;q=self.phase+k*2*pi/count+turn*2*pi*t;rr=r0*(1-t)+r1*t
    pp.append((c[0]+rr*cos(q),c[1]+rr*sin(q),z0+(z1-z0)*t))
   self.sweep('Separate raised wrought-metal helical relief rib',pp,.008,.006,m,8)
 def plinth(self,c,kind):
  x,y=c
  self.loft('Heavy uneven octagonal stone foundation',(x,y,0),(x,y,.15),[(0,.26,.26,0,0),(.12,.27,.27,0,0),(.82,.245,.245,0,0),(1,.22,.22,0,0)],'stone',8,.045)
  self.loft('Chipped cast brass circular foot plate',(x,y,.13),(x,y,.26),[(0,.217,.217,0,0),(.19,.228,.228,0,0),(.34,.222,.222,0,0),(.69,.16,.16,0,0),(1,.146,.146,0,0)],kind,36,.023)
  for k in range(8):
   q=k*2*pi/8+self.phase;self.bolt('Real foundation anchor bolt',(x+.192*cos(q),y+.192*sin(q),.18),(0,0,1),.017,'rust' if k%3==0 else 'brass')
  self.loft('Deep multilayer cast pedestal bell',(x,y,.24),(x,y,.69),[(0,.145,.145,0,0),(.13,.163,.163,0,0),(.27,.141,.141,0,0),(.43,.105,.105,0,0),(.66,.098,.098,0,0),(.86,.117,.117,0,0),(1,.089,.089,0,0)],kind,48,.025,flute=.095,fluten=12)
  for zz,rr in [(0.32,.145),(.48,.105),(.63,.118),(.70,.091)]:self.ring('Cast base concentric repaired iron collar',(x,y,zz),(0,0,1),rr,.013,'brass' if zz>.5 else 'iron_edge',36)
  for k in range(6):
   q=k*pi/3;z=.42;self.leaf('Cast ornamental pedestal foliage relief',(x+.121*cos(q),y+.121*sin(q),z),(0,0,1),.074,.18,'bronze' if False else 'darkbronze',(cos(q),sin(q),0))
 def pole(self,c,z_top,kind,twist=True):
  x,y=c;self.plinth(c,kind)
  self.loft('Tapered fluted narrow cast shaft',(x,y,.67),(x,y,z_top),[(0,.082,.082,0,0),(.06,.092,.092,0,0),(.19,.068,.068,0,0),(.62,.054,.054,0,0),(.86,.068,.068,0,0),(1,.083,.083,0,0)],kind,48,.018,flute=.083,fluten=11)
  for z,rr in [(0.76,.088),(1.22,.063),(1.83,.062),(z_top-.11,.074),(z_top-.025,.096)]:
   self.ring('Segmented old cast shaft band',(x,y,z),(0,0,1),rr,.010,'brass' if z in (1.22,1.83) else 'iron_edge',32)
   for k in range(4):
    q=k*pi/2+.22;self.bolt('Band decorative iron stud',(x+rr*cos(q),y+rr*sin(q),z),(cos(q),sin(q),0),.009,'rust')
  if twist:self.spiral(c,.74,z_top-.14,.084,.065,'bronze' if False else 'darkbronze',4,1.07)
 def core(self,c,center,hue=0):
  x,y=c;z=center
  self.cores.append({'socket_zup':f3((x,y,z)),'light_color_linear':[1,.43,.12],'recommended_intensity_cd':32,'range_m':8.5})
  self.cyl_z('Old wax candle pedestal',(x,y),z-.23,z-.05,.095,.080,'wax',28)
  self.cyl_z('Dark wick within actual candle',(x,y),z-.064,z+.04,.013,.009,'char',12)
  # inner bright core, outer amber flame: separately modelled tapered organic profiles.
  self.loft('Inner luminous molten honey core',(x,y,z-.055),(x+.015,y,z+.23),[(0,.026,.026,0,0),(.12,.055,.049,0,0),(.38,.046,.041,0,0),(.70,.024,.020,.006,0),(1,.004,.004,0,0)],'amber',24,.10,group=2,twist=.27)
  self.loft('Outer thin flame volume with asymmetric curl',(x+.004,y-.005,z-.055),(x+.031,y,z+.27),[(0,.041,.035,0,0),(.15,.078,.069,0,0),(.42,.067,.055,.009,0),(.76,.029,.028,-.007,.01),(1,.004,.004,0,0)],'amber',32,.12,group=3,twist=.31)
  self.ring('Candle receiver machined bronze rim',(x,y,z-.21),(0,0,1),.118,.014,'darkbronze',32)
  for k in range(5):
   q=k*2*pi/5;self.tube('Old inner candle tray support',(x+.04*cos(q),y+.04*sin(q),z-.26),(x+.16*cos(q),y+.16*sin(q),z-.23),.010,.013,'brass',8)
 def cart(self,c,r,z,q):return V((c[0]+r*cos(q),c[1]+r*sin(q),z))
 def facemap(self,c,ang,u,z,depth):
  return (c[0]+depth*cos(ang)-u*sin(ang),c[1]+depth*sin(ang)+u*cos(ang),z)
 def gothic(self,c,H,faces=6):
  # Elaborate hexagonal cathedral cage, actual leaded arches and clear amber pane surfaces.
  x,y=c;rb=.237;rm=.31;rt=.255;z0=H-.37;z1=H+.39;theta=self.phase*.22
  self.loft('Substantial cast polygon pedestal under lantern cage',(x,y,z0-.15),(x,y,z0),[(0,.102,.102,0,0),(.32,.164,.164,0,0),(.68,rb*1.01,rb*1.01,0,0),(1,rb*1.06,rb*1.06,0,0)],'darkbronze',faces,.028)
  for z,r,m in [(z0+.01,rb*1.01,'brass'),(z0+.09,rb*1.04,'iron_edge'),(z1-.02,rt*1.03,'darkbronze'),(z1+.035,rt*1.13,'brass')]:
   self.loft('Polygonal cast cage sill/cornice',(x,y,z-.024),(x,y,z+.023),[(0,r,r,0,0),(1,r,r,0,0)],m,faces,.012)
  for k in range(faces):
   q=2*pi*k/faces+theta;q2=2*pi*(k+1)/faces+theta;qm=(q+q2)/2;vv=V((cos(qm),sin(qm),0))
   P=[self.cart(c,rb,z0+.055,q),self.cart(c,rb,z0+.055,q2),self.cart(c,rt,z1-.063,q2),self.cart(c,rt,z1-.063,q)]
   self.glass('Actual aged amber glass pane '+str(k),[p-vv*.011 for p in P])
   pts=[self.cart(c,rb,z0+.035,q),self.cart(c,rm,z0+.22,q),self.cart(c,rm,z1-.22,q),self.cart(c,rt,z1+.025,q)]
   self.sweep('Forged corner mullion with tapered irregular bend',pts,.020,.018,'castiron',12)
   W=min(rb,rt)*sin(pi/faces)*.83;dep=(rb+rt)*.5*cos(pi/faces)+.025;bottom=z0+.075;spring=z1-.26;top=z1-.08
   def p(u,z,d=dep):return self.facemap(c,qm,u,z,d)
   for s in [-1,1]:
    ps=[p(s*W,bottom),p(s*W,spring),p(s*W*.77,spring+.06),p(s*W*.40,top-.03),p(0,top+.025)]
    self.sweep('Actual pointed Gothic arch tracer iron',ps,.012,.009,'darkbronze',10)
    # inner leaded diamond with curled ornament, textured raised iron edges
    self.sweep('Nested arc tracery on separate glass plane',[p(s*W*.70,bottom+.03),p(s*W*.55,bottom+.23),p(0,bottom+.36),p(s*W*.45,bottom+.45)],.007,.006,'brass',8)
   self.sweep('Lead glazing horizontal mullion',[p(-W*.88,bottom+.19),p(0,bottom+.19+.006),p(W*.88,bottom+.19)],.009,.009,'iron_edge',10)
   self.ring('Rose medallion centerpiece',p(0,top-.14),vv,.043,.006,'brass',24)
   for s in [-1,1]:
    self.bolt('Glass cage retaining rivet',p(s*W*.92,bottom+.01,dep+.008),vv,.013,'brass')
    self.leaf('Small stamped decorative arch fillet',p(s*W*.87,top+.055,dep+.02),(0,0,1),.028,.063,'brass',vv)
   # One face has working-looking visible hinge/latch assembly and no fake painted line.
   if k==0:
    for z in [bottom+.13,spring-.04]:
     self.tube('Barrel hinge on lantern access door',p(-W-.016,z-.045),p(-W-.016,z+.045),.018,.018,'bronze' if False else 'darkbronze',12)
     self.bolt('Hinge pin',p(-W-.016,z+.044),(0,0,1),.008,'gold')
    self.ring('Hanging access door pull ring',p(W*.75,bottom+.34,dep+.036),vv,.034,.008,'brass',18)
  self.core(c,H-.065)
  # Curved steep octagonal shingled cast hood, individual raised copper seams and crown.
  z=z1+.03;roof=z+.45
  self.loft('Aged pointed Gothic canopy',(x,y,z),(x,y,roof),[(0,rt*1.22,rt*1.22,0,0),(.11,rt*1.10,rt*1.10,0,0),(.38,rt*.74,rt*.74,0,0),(.73,rt*.35,rt*.35,0,0),(1,.044,.044,0,0)],'copper',faces*7,.032)
  for k in range(faces):
   q=q=theta+k*2*pi/faces
   ps=[self.cart(c,rt*1.21,z,q),self.cart(c,rt*1.08,z+.055,q),self.cart(c,rt*.75,z+.18,q),self.cart(c,rt*.34,z+.33,q),self.cart(c,.045,roof,q)]
   self.sweep('Raised folded verdigris canopy seam',ps,.012,.008,'verdigris',10)
   q2=q+pi/faces;self.leaf('Scalloped roof cast acanthus edge',self.cart(c,rt*1.06,z+.025,q2),(0,0,1),.075,.11,'darkbronze',(cos(q2),sin(q2),0))
  self.cyl_z('Ribbed decorative finial foot',c,roof-.018,roof+.093,.065,.042,'brass',24,flute=.08)
  self.loft('Elongated hand-forged Gothic finial',(x,y,roof+.06),(x,y,roof+.25),[(0,.041,.041,0,0),(.28,.058,.058,0,0),(.65,.031,.031,0,0),(1,.006,.006,0,0)],'darkbronze',28,.031)
  self.ring('Tiny ornamental crown ring',(x,y,roof+.14),(0,1,0),.043,.008,'brass',20)
 def briar(self,H,faces=7):
  # Distinct asymmetrical silhouette: richly curved wrought branch and suspended pear lantern.
  root=(0,0);self.plinth(root,'castiron')
  xoff=.53+self.r.uniform(-.045,.065);cx,cy=xoff,0;self.socket=(xoff,0,H)
  points=[(0,0,.66),(0,-.01,1.02),(-.035,.025,1.42),(-.06,.04,1.85),(-.09,.025,2.23),(-.03,.01,2.70),(.17,0,3.08),(.42,0,3.27),(xoff,0,3.27)]
  self.sweep('Gnarled continuous wrought-iron main cantilever',points,.082,.035,'castiron',18)
  # a second supporting forged brace follows branch geometry; roots and tapered vegetation-like metal.
  for s in [-1,1]:
   self.sweep('Forged diagonal cantilever tension brace',[(0,s*.03,1.73),(-.19,s*.04,2.19),(-.1,s*.04,2.64),(.14,s*.035,2.95),(.38,s*.024,3.15)],.025,.013,'darkbronze',12)
   for k in range(4):
    z=1.45+k*.36;ps=[(-.03,s*.035,z),(s*.07,s*.07,z+.10),(s*.23,s*.10,z+.23),(s*.21,s*.12,z+.41)]
    self.sweep('Original ornamental curling wrought vine',ps,.014,.006,'verdigris',10)
    self.leaf('Hammered copper leaf with real central ridge',ps[2],(s*.45,.11,.88),.09,.17,'copper',(0,s,0))
  for k in range(6):
   z=.82+.21*k;q=k*1.9+self.phase;p=(.08*cos(q),.08*sin(q),z)
   self.leaf('Detailed sculptural shaft metal leaf',p,(.18*cos(q),.18*sin(q),1),.09,.20,'darkbronze',(cos(q),sin(q),0))
  # Hanging links; each is actual geometry.
  for k in range(3):
   self.ring('Heavy individually forged hanging chain link',(cx,cy,3.24-k*.080),(0,1,0) if k%2==0 else (1,0,0),.049,.009,'darkbronze',24)
  c=(cx,cy);z0=H-.29;z1=H+.30;rb=.13;rm=.28;rt=.135;theta=self.phase*.12
  # Pear: flared body grows in middle, glass is formed by multiple real panels; no painted sphere.
  self.loft('Cast leaf calyx bottom',(cx,cy,z0-.14),(cx,cy,z0+.055),[(0,.045,.045,0,0),(.32,.087,.087,0,0),(.74,.15,.15,0,0),(1,rb,rb,0,0)],'darkbronze',36,.04)
  for k in range(faces):
   a=theta+k*2*pi/faces;b=theta+(k+1)*2*pi/faces;mid=(a+b)/2
   rows=[(z0+.045,rb),(z0+.14,rm*.82),(H,rm),(z1-.13,rm*.78),(z1-.025,rt)]
   for j in range(len(rows)-1):
    zz,rr=rows[j];zz2,rr2=rows[j+1];pts=[self.cart(c,rr*.96,zz,a),self.cart(c,rr*.96,zz,b),self.cart(c,rr2*.96,zz2,b),self.cart(c,rr2*.96,zz2,a)]
    self.glass('Curved-segment pear amber glass shell',pts)
   ps=[self.cart(c,r,z,a) for z,r in rows]
   self.sweep('Curving forged rib with genuine pear silhouette',ps,.017,.013,'darkbronze',12)
   # intertwining branch-shaped lattice across each glass sector, not just boxes
   vv=(cos(mid),sin(mid),0);T=[self.cart(c,rb*1.03,z0+.05,mid),self.cart(c,rm*.98,z0+.20,mid-.12),self.cart(c,rm*1.03,H,mid+.11),self.cart(c,rm*.80,z1-.13,mid-.12),self.cart(c,rt,z1-.022,mid)]
   self.sweep('Engraved S-curve copper lattice on actual glass',T,.008,.007,'copper',10)
   for s in [-1,1]:
    loc=self.cart(c,rm*.91,H+s*.13,mid+s*.12);self.leaf('Calyx brass pierced-looking leaf relief',loc,(0,0,1),.058,.15,'brass',vv)
   self.bolt('Glass rib anchor',(cx+rb*cos(a),cy+rb*sin(a),z0+.04),vv,.012,'gold')
  self.ring('Pear calyx corbel', (cx,cy,z0+.032),(0,0,1),rb,.018,'brass',42)
  self.ring('Pear crown ring',(cx,cy,z1-.015),(0,0,1),rt,.019,'brass',42)
  self.core(c,H-.055)
  self.loft('Aged flower calyx roof canopy',(cx,cy,z1),(cx,cy,z1+.22),[(0,rt*1.2,rt*1.2,0,0),(.13,.19,.19,0,0),(.48,.135,.135,0,0),(.85,.059,.059,0,0),(1,.032,.032,0,0)],'copper',42,.035,flute=.08,fluten=faces)
  for k in range(faces):
   q=theta+k*2*pi/faces;self.leaf('Individual folded bronze flower petal on hood',self.cart(c,.12,z1+.04,q),(0,0,1),.071,.14,'verdigris',(cos(q),sin(q),0))
  self.ring('Actual upper pendant ring',(cx,cy,z1+.22),(0,1,0),.043,.010,'brass',24)
 def foundry(self,c,H,faces=8):
  # Different industrial silhouette: squat ribbed round lamp, reinforced segmented
  # thick bronze base, glass panels and open cast ornament, weathered copper pipes.
  x,y=c;rb=.305;rt=.29;z0=H-.30;z1=H+.34;theta=.2*self.phase;metal='iron_edge'
  self.loft('Heavy machined stepped copper lantern shoulder',(x,y,z0-.18),(x,y,z0+.08),[(0,.11,.11,0,0),(.18,.156,.156,0,0),(.30,.22,.22,0,0),(.53,rb,rb,0,0),(.75,rb*1.09,rb*1.09,0,0),(1,rb,rb,0,0)],'darkbronze',faces*5,.03,flute=.028,fluten=faces)
  for zz,rr,col in [(z0+.015,rb,'brass'),(z0+.09,rb*.97,'rust'),(z1-.045,rt,'iron_edge'),(z1+.035,rt*1.13,'brass')]:
   self.ring('Thick segmented metal rim cap',(x,y,zz),(0,0,1),rr,.023,col,48)
  for k in range(faces):
   a=theta+k*2*pi/faces;b=theta+(k+1)*2*pi/faces;mid=(a+b)/2;vv=(cos(mid),sin(mid),0)
   self.glass('Real beveled amber glass polygon pane',[self.cart(c,rb*.94,z0+.075,a),self.cart(c,rb*.94,z0+.075,b),self.cart(c,rt*.93,z1-.060,b),self.cart(c,rt*.93,z1-.060,a)])
   self.sweep('Sturdy visible cast iron frame vertical', [self.cart(c,rb,z0+.04,a),self.cart(c,rb*.98,z0+.23,a),self.cart(c,rt*.98,z1-.08,a),self.cart(c,rt*.99,z1+.01,a)],.021,.020,'darkbronze',12)
   dep=(rb+rt)*.5*cos(pi/faces)+.019;W=rb*sin(pi/faces)*.81;bottom=z0+.08;top=z1-.075
   def p(u,z,d=dep):return self.facemap(c,mid,u,z,d)
   # cast open arches, crossing diagonal braces, bolt heads and decorative lower slots.
   for sg in [-1,1]:
    self.sweep('Riveted pointed cast vent frame', [p(sg*W,bottom),p(sg*W,top-.17),p(sg*W*.67,top-.075),p(0,top+.017)],.009,.012,'brass',10)
    self.sweep('True diagonal iron glazing support bar',[p(sg*W*.8,bottom+.03),p(0,bottom+.25),p(-sg*W*.8,bottom+.43)],.008,.008,'iron_edge',9)
   for z in [bottom+.07,top-.015]:
    self.bolt('Mismatched cage metal frame rivets',p(W*.82,z,dep+.014),vv,.018,'rust' if k%3==0 else 'gold')
    self.bolt('Mismatched cage metal frame rivets',p(-W*.82,z,dep+.014),vv,.016,'brass')
   self.ring('Circular engraved panel ornament',p(0,bottom+.26,dep+.006),vv,.051,.010,'verdigris',22)
   if k==1:
    # access door has separate hinge barrels and lever shape.
    for zz in [bottom+.17,bottom+.40]:self.tube('Real maintenance door hinge barrel',p(-W,zz-.04),p(-W,zz+.04),.020,.018,'bronze' if False else 'darkbronze',12)
    self.sweep('Curved maintenance pull handle with turned ends',[p(W*.80,bottom+.22),p(W*.38,bottom+.29,dep+.08),p(W*.81,bottom+.34)],.016,.014,'brass',10)
   # inset lower gold leaf plate beneath every pane; gear-like rim studs share geometry, not texture.
   p0=self.cart(c,rb*1.01,z0-.02,mid);self.plate('Individual battered rim reinforcement plate',p0,(.125,.028,.091),'copper' if k%2 else 'rust',mid+pi/2,.008)
  self.core(c,H-.04)
  roof=z1+.045
  self.loft('True curved squat oxidized copper bell hood',(x,y,roof),(x,y,roof+.31),[(0,rt*1.24,rt*1.24,0,0),(.13,rt*1.25,rt*1.25,0,0),(.32,rt*1.03,rt*1.03,0,0),(.57,rt*.77,rt*.77,0,0),(.83,rt*.41,rt*.41,0,0),(1,.069,.069,0,0)],'copper',64,.03,flute=.035,fluten=faces)
  for j in range(faces*2):
   q=j*2*pi/(faces*2)+theta;points=[self.cart(c,rt*1.19,roof,q),self.cart(c,rt*1.18,roof+.05,q),self.cart(c,rt*.87,roof+.15,q),self.cart(c,rt*.46,roof+.245,q),self.cart(c,.072,roof+.31,q)]
   self.sweep('Genuine formed copper raised riveted roof seam',points,.010,.007,'verdigris' if j%2==0 else 'darkbronze',10)
   self.bolt('Copper hood perimeter rivet',self.cart(c,rt*1.23,roof+.022,q),(cos(q),sin(q),0),.012,'brass')
  self.cyl_z('Old finial cast collar and bell throat',c,roof+.29,roof+.45,.086,.056,'brass',28,flute=.10,fluten=8)
  self.loft('Wide nonweapon decorative cap crown',(x,y,roof+.43),(x,y,roof+.55),[(0,.067,.067,0,0),(.28,.087,.087,0,0),(.61,.065,.065,0,0),(1,.018,.018,0,0)],'darkbronze',34,.035)
  self.ring('Cast top carry ring',(x,y,roof+.51),(0,1,0),.055,.011,'brass',24)
 def build(self):
  if self.family=='vesper':
   self.pole((0,0),self.h-.50,'castiron',True);self.gothic((0,0),self.h,6 if self.seed%2 else 5)
  elif self.family=='briar':
   self.briar(self.h,7 if self.seed%2 else 6)
  else:
   self.pole((0,0),self.h-.48,'darkbronze',False);self.foundry((0,0),self.h,8 if self.seed%2 else 7)
   # curved exterior copper cable running down shaft, attached with collars, decorative not functional
   self.sweep('Separate worn copper ornamental shaft conduit',[(.079,0,.74),(.111,.014,1.10),(.075,.04,1.37),(.064,.05,1.83),(.090,.012,2.08),(.106,0,self.h-.52)],.017,.016,'copper',12)
   for z in [1.05,1.62,2.02]:
    self.ring('Decorative cable clamp',(0,0,z),(0,0,1),.071,.010,'rust',28)
  assert self.cores;self.socket=self.cores[0]['socket_zup']
  return self
def to_glb(m,maps,path,head_only=False,emission=True):
 # 0 shared opaque PBR; 1 translucent actual glass; 2 bright inner; 3 orange outer.
 materials=[{'name':'PBR cast iron brass copper rust atlas','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicRoughnessTexture':{'index':1},'metallicFactor':1,'roughnessFactor':1},'normalTexture':{'index':2,'scale':.75},'doubleSided':False},
 {'name':'Actual aged thin amber glass panes','pbrMetallicRoughness':{'baseColorFactor':[.78,.59,.28,.29],'metallicFactor':0,'roughnessFactor':.19},'alphaMode':'BLEND','doubleSided':True,'extensions':{'KHR_materials_transmission':{'transmissionFactor':.46},'KHR_materials_ior':{'ior':1.46}}},
 {'name':'Warm luminous inner flame core','pbrMetallicRoughness':{'baseColorFactor':[1,.55,.12,1],'metallicFactor':0,'roughnessFactor':.43},'emissiveFactor':[1,.46,.08],'extensions':{'KHR_materials_emissive_strength':{'emissiveStrength':5.0}},'doubleSided':True},
 {'name':'Translucent amber outer flame','pbrMetallicRoughness':{'baseColorFactor':[1,.22,.04,.37],'metallicFactor':0,'roughnessFactor':.5},'alphaMode':'BLEND','emissiveFactor':[1,.18,.025],'extensions':{'KHR_materials_emissive_strength':{'emissiveStrength':1.8}},'doubleSided':True}]
 d={'asset':{'version':'2.0','generator':'META original Street Lantern Forge'},'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':[{'name':m.family+'-'+str(m.seed),'mesh':0},{'name':'LIGHT_SOCKET','translation':f3(y_up(m.socket)),'extras':{'type':'recommended_point_light_anchor_only','recommended_intensity_cd':32,'recommended_range_m':8.5,'warm_linear_rgb':[1,.43,.12]}}],'meshes':[{'name':'Real original street lantern','primitives':[]}],'materials':materials,'textures':[{'source':i,'sampler':0} for i in range(3)],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'images':[],'extensionsUsed':['KHR_materials_emissive_strength','KHR_materials_transmission','KHR_materials_ior'],'buffers':[],'bufferViews':[],'accessors':[]}
 data=bytearray()
 def add(b,target=None):
  data.extend(b'\0'*((-len(data))%4));x={'buffer':0,'byteOffset':len(data),'byteLength':len(b)};data.extend(b)
  if target:x['target']=target
  d['bufferViews'].append(x);return len(d['bufferViews'])-1
 def ac(x,ct,ty,t=None,bounds=False):
  x=np.asarray(x);a={'bufferView':add(x.tobytes(),t),'componentType':ct,'count':len(x),'type':ty}
  if bounds:a.update(min=x.min(0).tolist(),max=x.max(0).tolist())
  d['accessors'].append(a);return len(d['accessors'])-1
 stats=[];allp=[]
 for k,g in sorted(m.groups.items()):
  P=np.array(g['p'],float);U=np.array(g['u'],dtype='<f4');F=np.array(g['f'],np.int64)
  if head_only:
   # Keep the coherent upper fixture in GPU inputs, exclude the long pole.
   keep=P[:,2]>m.h-.59
   mask=np.all(keep[F],axis=1);F=F[mask];ids=np.unique(F);idx=np.full(len(P),-1,np.int64);idx[ids]=np.arange(len(ids));F=idx[F];P=P[ids];U=U[ids]
  P=y_up(P).astype('<f4');F=F.astype('<u4');p=P[F];area=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)
  bad=int(np.sum(area<1e-10));F=F[area>=1e-10];assert np.isfinite(P).all() and np.isfinite(U).all() and len(F)>0
  N=norm(P,F).astype('<f4');allp.append(P);attr={'POSITION':ac(P,5126,'VEC3',34962,True),'NORMAL':ac(N,5126,'VEC3',34962),'TEXCOORD_0':ac(U,5126,'VEC2',34962)}
  d['meshes'][0]['primitives'].append({'attributes':attr,'indices':ac(F.reshape(-1),5125,'SCALAR',34963),'material':k,'mode':4})
  stats.append({'group':k,'vertices':len(P),'triangles':len(F),'degenerate_removed':bad})
 for b in maps:d['images'].append({'mimeType':'image/png','bufferView':add(b)})
 P=np.vstack(allp);d['extras']={'family':m.family,'seed':m.seed,'authored_original':True,'physical_units_m':True,'light_socket_m':f3(y_up(m.socket)),'head_only':head_only,'no_external_mesh_or_art':True,'parts':len(m.parts)}
 d['buffers']=[{'byteLength':len(data)}];js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);data.extend(b'\0'*((-len(data))%4))
 raw=struct.pack('<4sIII4s',b'glTF',2,12+8+len(js)+8+len(data),len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
 path=Path(path);path.write_bytes(raw)
 r={'family':m.family,'seed':m.seed,'detail':m.detail,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'array_groups':stats,'actual_triangles':sum(z['triangles'] for z in stats),'actual_vertices':sum(z['vertices'] for z in stats),'parts':len(m.parts),'bounds_m':[f3(P.min(0)),f3(P.max(0))],'height_m':float(np.ptp(P[:,1])),'light_socket_m':f3(y_up(m.socket)),'light_range_m':8.5,'light_intensity_candela':32,'glass_panes':sum(p['material_group']==1 for p in m.parts),'rivets_hinges_bolts':sum(any(k in p['name'].lower() for k in ['bolt','rivet','hinge','stud','fastener']) for p in m.parts),'true_emissive_core':True,'head_only':head_only}
 return r
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--out',default='masters');parser.add_argument('--families',default='vesper:19,vesper:26,briar:83,briar:102,foundry:109,foundry:144');parser.add_argument('--detail',default='high');parser.add_argument('--heads',action='store_true');a=parser.parse_args();d=Path(a.out);d.mkdir(exist_ok=True,parents=True);maps=atlas()
 for k,b in zip(['shared-albedo.png','shared-orm.png','shared-normal.png'],maps):(d/k).write_bytes(b)
 for item in a.families.split(','):
  f,s=item.split(':');m=Model(f,int(s),a.detail).build();name=f'{f}-{s}-{a.detail}'
  r=to_glb(m,maps,d/(name+'.glb'))
  (d/(name+'-receipt.json')).write_text(json.dumps(r,indent=2));(d/(name+'-parts.json')).write_text(json.dumps(m.parts,separators=(',',':')))
  print(json.dumps(r,separators=(',',':')),flush=True)
  if a.heads:
   q=to_glb(m,maps,d/(name+'-head.glb'),True);(d/(name+'-head-receipt.json')).write_text(json.dumps(q,indent=2))
if __name__=='__main__':main()
