from pathlib import Path
import numpy as np, random,time
from scipy.ndimage import gaussian_filter
from PIL import Image
from numba import njit,prange
import original_render as src
P=Path(__file__).parent
src.B=[list(a) for i,a in enumerate(src.boxes) if i<2 or not (a[2]<-11.5 or (-1.81<=a[0]<=.85 and a[2]<-5.2 and a[5]<-5.05))]
box=src.box; random.seed(707)
for x,z,w,h,d in [(-6,-19,4.6,19,3),(1.8,-16,4,20,3),(-1.9,-28,3.8,28,4),(5.1,-26,4,29,4),(-9,-31,5,30,3),(-.2,-40,6,36,3)]:
 front=z+d;box(x,0,z,w,h,d,(.075,.10,.13),1)
 for floor in np.arange(1.3,h-1,1.85):
  for xx in np.arange(x+.24,x+w-.4,1.0):
   co=random.choice([(.08,.13,.16),(.13,.25,.27),(.51,.23,.095),(.30,.16,.11),(.13,.29,.37),(.53,.33,.15)]);emi=random.choice([0,0,.12,.35,.75,1.5]);box(xx,floor,front+.015,.52,.74,.025,co,4,emi)
for x in [-1.8,.53]:
 box(x,0,-10,.22,8,3.7,(.15,.18,.18),1)
 for y in [2.9,5.9,7.9]:box(x-.12,y,-10,.44,.12,4.1,(.13,.13,.12),2)
for y in [4.0,7.1]:box(-1.8,y,-7.25,2.65,.18,.28,(.12,.12,.11),2)
for x,y,z,w,h,c in [(-1.32,2.4,-9.55,.28,1.15,(.21,.72,.50)),(-.78,4.6,-13.2,.6,.22,(.8,.21,.055)),(.32,3.0,-13.4,.36,.36,(.25,.50,.72)),(-.86,7.2,-17.8,.7,.25,(.66,.36,.11))]:
 box(x-.05,y-.05,z-.05,w+.1,h+.1,.07,(.06,.07,.07),2);box(x,y,z+.025,w,h,.03,c,5,1.7)
for x0,x1,z,y in [(-7.9,-3.15,-2.65,4.00),(1.50,5.95,-2.17,4.04),(-7.65,-5.02,-2.65,6.55)]:
 front=z+.74;box(x0,y-.14,z,x1-x0,.14,.94,(.17,.14,.11),2);box(x0,y+.86,front,x1-x0,.065,.075,(.17,.12,.08),2);box(x0,y+.12,front,x1-x0,.045,.045,(.08,.09,.085),2)
 for x in np.arange(x0,x1+.01,.22):box(x,y,front,.028,.88,.035,(.08,.10,.10),2)
lights=src.lights.copy();lights[0,6]=27;lights[1,6]=8;lights[2,6]=5.;lights[3,6]=3.5;lights[4,6]=4;lights[5]=[-.7,3.5,-8.,.28,.65,.42,6]
lights=np.vstack([lights,[-5.9,5.15,-1.9,1,.39,.12,3.4],[3.6,5.25,-1.55,.20,.50,.75,2.4]])
bs=np.array(src.B,np.float64);tx=src.textures;cam=np.array([-.25,2.25,10.]);
@njit(parallel=True,cache=False,fastmath=True)
def render(w,h,bs,tx,ls,cam,ox,oy):
 rgb=np.zeros((h,w,3),np.float32);dep=np.zeros((h,w),np.float32);f=np.array([.01,-.055,-1.]);f/=np.sqrt(np.dot(f,f));r=np.array([1.,0.,.01]);r/=np.sqrt(np.dot(r,r));up=np.cross(r,f)
 for iy in prange(h):
  for ix in range(w):
   d=f+r*((ix+.5+ox-300.)/198*.43)+up*((198-iy-.5-oy)/198*.43);d/=np.sqrt(np.dot(d,d));v,t=src.shade(cam,d,bs,tx,ls,0);rgb[iy,ix]=v;dep[iy,ix]=min(40,t)
 return rgb,dep
w,h=700,650;ox,oy=-50,-200
now=time.time();rgb,dep=render(w,h,bs,tx,lights,cam,ox,oy);print('render',time.time()-now,len(bs),flush=True)
glow=np.maximum(rgb-.38,0);bloom=gaussian_filter(glow,(3.2,3.2,0))*.48+gaussian_filter(glow,(13,13,0))*.55
Y,X=np.mgrid[oy:oy+h,ox:ox+w];fog=np.exp(-((X-285)/49)**2-((Y-166)/113)**2)*.033; fog*=np.clip((dep-7)/9,0,1)
linear=rgb+bloom+fog[...,None]*np.array([1,.46,.18]);mapped=(1-np.exp(-linear*1.15))**.56
rng=np.random.default_rng(98);mapped+=rng.normal(0,.0045,(h,w,1));mapped*=np.maximum(.60,1-.12*((X-300)/400)**2-.08*((Y-175)/450)**2)[...,None];mapped=np.clip(mapped,0,1)
Image.fromarray(np.uint8(mapped*255)).save(P/'overscan.jpg',quality=94);Image.fromarray(np.uint8(np.clip(dep[200:596,50:650]/40*255,0,255))).save(P/'depth.png');np.savez_compressed(P/'art-scene.npz',boxes=bs,lights=lights,cam=cam)
