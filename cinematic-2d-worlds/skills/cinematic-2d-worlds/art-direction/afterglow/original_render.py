import numpy as np, math, random,time
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
from numba import njit,prange
from pathlib import Path
P=Path(__file__).parent;random.seed(31);B=[]
def box(x,y,z,w,h,d,col,m=0,e=0): B.append([x,y,z,x+w,y+h,z+d,*col,m,e])
box(-30,-.2,-30,60,.2,50,(.14,.16,.17),6);box(-15,0,-3.6,30,.12,2.15,(.22,.21,.19),8)
box(-16,0,-13,32,13,1,(.15,.18,.20),1)
for j in range(4):
 for k in range(12):
  if random.random()<.8:box(-14+k*2.4,2+j*2.5,-11.99,.7,1.1,.04,(.045,.085,.09),4,random.choice([0,.04,.17]))
def shop(x,w,h,z,c,k):
 box(x,3.3,z-2.3,w,h-3.3,2.3,c,1);box(x,0,z-2.3,.38,3.3,2.3,c,1);box(x+w-.33,0,z-2.3,.33,3.3,2.3,c,1);box(x+.35,0,z-2.25,w-.7,3.15,.17,(.085,.095,.08),1);box(x,3.05,z-.11,w,.27,.29,(.20,.16,.12),2);box(x+.1,.12,z-1.65,w-.2,.14,1.8,(.19,.15,.11),8)
 for xx in [x+.39,x+w-.44]:box(xx,0,z-.04,.095,3.15,.13,(.17,.15,.12),2)
 box(x+.6,2.86,z-1.25,w-1.2,.075,.13,(.65,.40,.22) if k==0 else (.2,.65,.60),5,2.7)
 for sy in [.78,1.35,1.92,2.45]:
  box(x+.5,sy,z-1.92,w-1,.075,.48,(.17,.115,.075),3)
  for j in range(int((w-1)*4)):
   xx=x+.56+j*.24+random.uniform(-.03,.03);hh=random.uniform(.12,.29);ww=random.uniform(.07,.16);co=random.choice([(.38,.19,.12),(.31,.34,.23),(.16,.28,.29),(.5,.40,.25),(.18,.14,.11)])
   box(xx,sy+.075,z-1.75,ww,hh,.14,co,8)
   if hh>.23:box(xx+ww*.25,sy+.075+hh,z-1.72,ww*.5,.055,.085,(.27,.23,.16),2)
 box(x+.65,.27,z-.83,w-1.2,.71,.53,(.20,.14,.11) if k==0 else (.085,.27,.25),3);box(x+.53,.98,z-.9,w-.94,.1,.68,(.38,.29,.19),2)
 for j in range(int((w-1)*3)):box(x+.67+j*.32,.32,z-.29,.014,.55,.025,(.065,.055,.045),2)
 for yy in [4.1,6.7,9.3]:
  if yy+1.5>h:continue
  for xx in [x+.66,x+w-1.47]:
   box(xx-.10,yy-.11,z,.99,1.53,.12,(.10,.095,.09),2);box(xx,yy,z+.12,.78,1.30,.035,random.choice([(.07,.10,.11),(.17,.20,.17),(.21,.13,.07)]),4,random.choice([0,0,.09]))
   for u in [.08,.39,.70]:box(xx+u,yy,z+.16,.04,1.30,.055,(.055,.065,.06),2)
   box(xx,yy+.64,z+.16,.78,.055,.06,(.07,.07,.065),2);box(xx-.12,yy-.10,z+.12,1.02,.10,.21,(.27,.24,.19),0)
   if random.random()<.7:
    box(xx+.02,yy+.10,z+.19,.73,.38,.04,(.12,.12,.11),2)
    for i in range(7):box(xx+.03,yy+.13+i*.045,z+.235,.70,.014,.018,(.045,.05,.055),2)
 for yy in [3.55,6.1,8.85]:
  if yy<h:box(x,yy,z,w,.11,.22,(.18,.16,.13),0)
 for xx in [x+.17,x+w-.14]:
  box(xx,0,z+.15,.11,h,.11,(.095,.09,.075),2)
  for yy in np.arange(.5,h,1.4):box(xx-.035,yy,z+.12,.18,.055,.18,(.18,.15,.11),2)
 if k==0:
  box(x+.24,3.25,z+.10,w-.45,.68,.19,(.46,.045,.025),5,.85);box(x+.35,3.35,z+.30,w-.67,.46,.035,(.80,.15,.075),9,2.0)
 else:box(x+.54,2.55,z+.02,w-1.08,.08,.08,(.10,.62,.52),5,2.4)
 for j in range(int(w/.32)):
  xx=x+j*.32;co=((.35,.095,.06) if j%3 else (.25,.19,.13)) if k==0 else ((.14,.26,.38) if j%2==0 else (.50,.45,.34)); yy=2.69 if k==0 else 3.03
  box(xx,yy,z+.12,.32,.09,.86,co,7);box(xx,yy-.16+random.uniform(-.04,.02),z+.92,.32,.17,.10,co,7)
 for j in range(5):
  xx=x+.5+random.random()*(w-1.1);zz=z+.12+random.random()*.65;box(xx,.12,zz,.30,.32 if j%2 else .19,.31,(.24,.18,.095) if j%2 else (.12,.19,.17),3 if j%2 else 2)
shop(-8.5,6.7,11,-2.65,(.26,.16,.12),0);shop(.85,6.6,10,-2.17,(.17,.23,.25),1)
box(-1.8,0,-6.1,2.65,8,.55,(.15,.15,.14),1);box(-1.4,.12,-5.51,.75,2.6,.05,(.06,.08,.075),2);box(-.44,1.05,-5.47,.55,1,.13,(.12,.16,.14),2)
for j in range(6):box(-.4,1.14+j*.12,-5.33,.47,.028,.015,(.035,.05,.045),2)
box(-1.48,3.8,-5.4,.64,1.02,.16,(.08,.31,.25),5,.65);box(-1.37,3.96,-5.23,.42,.70,.02,(.20,.74,.37),10,1.6)
box(-2.0,3.62,-2.58,.10,.14,.92,(.19,.15,.10),2);box(-2.25,3.60,-1.66,.59,.14,.41,(.17,.12,.07),2);box(-2.16,3.55,-1.62,.41,.06,.29,(1.,.57,.22),5,4.)
box(7.45,0,-4,5,12,2.1,(.16,.15,.11),1);box(7.7,.15,-1.87,2,3.4,.08,(.095,.115,.09),2)
for j in range(24):box(7.73,.2+j*.135,-1.77,1.94,.031,.025,(.18,.18,.13),2)
for j in range(90):
 x=random.uniform(-10,10);z=random.uniform(-1.5,7);w=random.uniform(.025,.15);box(x,.013,z,w,random.uniform(.006,.025),w*random.uniform(.5,2.2),random.choice([(.20,.17,.12),(.11,.13,.11),(.27,.24,.18)]),8)
font='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf';tex=[]
for i,(txt,bg,fg) in enumerate([('NIGHT  MARKET',(155,28,15),(255,195,125)),('24 HRS',(10,78,49),(181,255,150))]):
 im=Image.new('RGB',(256,64),bg);d=ImageDraw.Draw(im);d.text((128,32),txt,font=ImageFont.truetype(font,31 if i==0 else 28),fill=fg,anchor='mm');tex.append(np.array(im)/255.)
boxes=np.array(B,np.float64);textures=np.array(tex,np.float64);lights=np.array([[-2.,3.49,-1.42,1.,.43,.12,18],[-4.8,3.08,-1.20,1.,.14,.055,10],[3.8,2.65,-1.08,.10,.63,.65,10],[3.6,2.66,-3.12,.28,.85,.65,6],[-5.,2.7,-3.75,1.,.49,.22,5],[-.7,3.4,-4.85,.25,.8,.38,4]])
@njit(cache=False,fastmath=True)
def hsh(x,y,z):return (math.sin(x*127.1+y*311.7+z*74.7)*43758.5453)%1.
@njit(cache=False,fastmath=True)
def noise(x,y,z):
 ix=math.floor(x);iy=math.floor(y);iz=math.floor(z);a=x-ix;b=y-iy;c=z-iz;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);v=0.
 for k in range(2):
  for j in range(2):
   for i in range(2):v+=hsh(ix+i,iy+j,iz+k)*(a if i else 1-a)*(b if j else 1-b)*(c if k else 1-c)
 return v
@njit(cache=False,fastmath=True)
def hit(o,d,bs,maxdist=1e5,skip=-1):
 inv=1./np.where(np.abs(d)<1e-10,1e-10,d);best=maxdist;idx=-1;axis=0;sgn=0.
 for i in range(len(bs)):
  if i==skip:continue
  b=bs[i];t0=(b[0]-o[0])*inv[0];t1=(b[3]-o[0])*inv[0];lo=min(t0,t1);hi=max(t0,t1);ax=0
  for j in range(1,3):
   t0=(b[j]-o[j])*inv[j];t1=(b[j+3]-o[j])*inv[j];v=min(t0,t1)
   if v>lo:lo=v;ax=j
   hi=min(hi,max(t0,t1))
  if lo>0.0001 and hi>=lo and lo<best:best=lo;idx=i;axis=ax;sgn=-1. if d[ax]>0 else 1.
 return best,idx,axis,sgn
@njit(cache=False,fastmath=True)
def shade(o,d,bs,tx,ls,depth):
 t,i,ax,sg=hit(o,d,bs)
 if i<0:return np.array([.012,.018,.023]),t
 b=bs[i];p=o+d*t;n=np.zeros(3);n[ax]=sg;m=int(b[9]);base=b[6:9].copy();e=b[10];x,y,z=p;u=x if ax!=0 else z;v=y if ax!=1 else z
 grain=hsh(math.floor(x*190),math.floor(y*190),math.floor(z*190));rough=noise(x*3.2,y*3.2,z*3.2);fine=noise(x*32,y*32,z*32);stain=noise(x*.83,y*1.5,z*.8);factor=.65+.25*rough+.23*fine+.13*grain
 if m==1:
  by=math.floor(v/.20);xx=(u+by*.19)/.38;yy=v/.20;edge=min(xx%1,1-xx%1,yy%1,1-yy%1);factor*=(.54 if edge<.038 else .75+.4*hsh(math.floor(xx),by,ax))*(.5+.6*stain)
 elif m==2:factor*=.62+.53*rough+.19*math.sin(v*40+fine*2)
 elif m==3:factor*=.64+.36*noise(u*7,v*60,z*9)
 elif m==6:
  ix=math.floor(x/.58);iz=math.floor(z/.37);edge=min((x/.58)%1,1-(x/.58)%1,(z/.37)%1,1-(z/.37)%1);factor*=(.55+.65*hsh(ix,iz,0))*(.45 if edge<.023 else 1.)
 elif m==7:factor*=.60+.32*noise(u*10,v*1.8,z*2)+.10*math.sin(u*140)
 elif m>=9 and ax==2:
  a=int(max(0,min(255,((x-b[0])/(b[3]-b[0]))*255)));j=int(max(0,min(63,(1-(y-b[1])/(b[4]-b[1]))*63)));base=tx[m-9,j,a].copy();factor=.82+.18*grain
 base*=factor;amb=.035+.055*max(n[1],0)+.02*max(n[2],0);ao=.56+.44*min(1.,max(0.,y)/1.6);out=base*amb*ao+base*e
 for li in range(len(ls)):
  l=ls[li];delta=l[:3]-p;dist=np.sqrt(np.dot(delta,delta));ld=delta/dist;nd=max(0.,np.dot(n,ld))
  if nd<.001:continue
  _,si,_,_=hit(p+n*.004,ld,bs,dist-.05,i);vis=1. if si<0 else .045;atten=l[6]/(1.4+dist*dist);out+=base*l[3:6]*atten*nd*vis
  hv=ld-d;hv/=max(1e-6,np.sqrt(np.dot(hv,hv)));spec=max(0.,np.dot(n,hv))**(32 if m in (2,4,6,8) else 12);out+=l[3:6]*atten*spec*vis*(.24 if m in (2,4,6,8) else .035)
 if m==6 and depth==0:
  rn=np.array([.025*(fine-.5),1.,.035*(rough-.5)]);rn/=np.sqrt(np.dot(rn,rn));rd=d-2*np.dot(d,rn)*rn
  if rd[1]>.002:
   r,rt=shade(p+n*.008,rd,bs,tx,ls,1);wet=.18+.62*max(0.,(stain-.25)/.75);fres=(1.-abs(d[1]))**2;out=out*(1-wet*fres)+r*wet*fres
 haze=1.-math.exp(-t*.012);out=out*(1.-haze)+np.array([.012,.017,.022])*haze;return out,t
@njit(parallel=True,cache=False,fastmath=True)
def render(w,h,bs,tx,ls,cam):
 rgb=np.zeros((h,w,3),np.float32);dep=np.zeros((h,w),np.float32);f=np.array([.01,-.055,-1.]);f/=np.sqrt(np.dot(f,f));r=np.array([1.,0.,.01]);r/=np.sqrt(np.dot(r,r));up=np.cross(r,f)
 for iy in prange(h):
  for ix in range(w):
   d=f+r*((ix+.5-w*.5)/(h*.5)*.43)+up*((h*.5-iy-.5)/(h*.5)*.43);d/=np.sqrt(np.dot(d,d));v,t=shade(cam,d,bs,tx,ls,0);rgb[iy,ix]=v;dep[iy,ix]=min(40,t)
 return rgb,dep
if __name__=='__main__':
 cam=np.array([-.25,2.25,10.]);w,h=600,396;now=time.time();rgb,dep=render(w,h,boxes,textures,lights,cam);print('seconds',time.time()-now,'objects',len(boxes),flush=True)
 glow=np.maximum(rgb-.60,0);bloom=gaussian_filter(glow,(5,5,0))*.3+gaussian_filter(glow,(18,18,0))*.38;linear=rgb+bloom;mapped=(1-np.exp(-linear*1.3))**.52;rng=np.random.default_rng(91);mapped+=rng.normal(0,.007,(h,w,1));yy,xx=np.ogrid[-1:1:h*1j,-1:1:w*1j];mapped*=np.maximum(.65,1-.18*(xx*xx+yy*yy))[...,None]
 Image.fromarray(np.uint8(np.clip(mapped*255,0,255))).save(P/'street.jpg',quality=92);Image.fromarray(np.uint8(np.clip(dep/40*255,0,255))).save(P/'depth.png');np.savez_compressed(P/'scene.npz',boxes=boxes,lights=lights,cam=cam)
