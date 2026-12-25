"""Original procedural top-down winter snow material reference, no imported imagery."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image
from pathlib import Path
rng=np.random.default_rng(47211)
H,W=1536,1250
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
x=X/W;y=Y/H
def noise(sy,sx=None):
    sx=sy if sx is None else sx
    a=rng.normal(size=(H,W)).astype(np.float32)
    a=gaussian_filter(a,(sy,sx),mode='reflect')
    return (a-a.mean())/(a.std()+1e-6)
def sat(v):return np.clip(v,0,1)
def sstep(lo,hi,v):
    t=sat((v-lo)/(hi-lo));return t*t*(3-2*t)
def warp(a,dx,dy):return map_coordinates(a,[Y+dy,X+dx],order=1,mode='reflect').astype(np.float32)
def norm(v):return (v-v.min())/(v.max()-v.min()+1e-6)
def blend(a,b,m):return a*(1-m)+b*m
# Asymmetrical spatial scales and domain warp prevent the wallpaper/grid look.
nL=noise(124,96);nM=noise(43,31);nS=noise(13,8);nF=noise(3,2);nMicro=noise(.9,.9)
dx=22*nL+7*nM;dy=25*noise(102,121)+6*nS
patch=warp(.62*nL+.31*nM+.12*nS,dx,dy)
wind=warp(noise(15,65),dx*.9,dy*1.2)
wind2=warp(noise(6,29),dx*.35,dy*.6)
# Loose powder rises gently, compact crust is flatter, exposed dark ice is confined to ruts/depressions.
powder=sstep(-.32,.52,patch+.25*wind)
crust=sstep(-.50,.85,-patch+.32*nS)*(1-powder*.7)
center=.26+.055*np.sin(y*5.1+.3)+.036*np.sin(y*12.7)+.012*noise(58,200)
rutsep=.125+.012*np.sin(y*8)
r1=np.exp(-((x-center-rutsep*.5)/(.023+.006*sat(nM*.4+.5)))**2)
r2=np.exp(-((x-center+rutsep*.5)/(.020+.005*sat(nS*.4+.5)))**2)
track=(r1*.85+r2*.78)*sstep(.12,.33,y)*sstep(.98,.76,y)
# Rutted snow compressed into faint icy troughs, irregular snowy berms beside tires.
d1=np.abs(x-center-rutsep*.5);d2=np.abs(x-center+rutsep*.5)
berm=(np.exp(-((d1-.034)/.012)**2)+np.exp(-((d2-.031)/.013)**2))*.5*sstep(.11,.37,y)*sstep(1.04,.80,y)
berm*=sat(.72+.20*nS+.13*nF)
soot=sat(.64*track+.23*sstep(.7,1.7,-patch+.7*nF)+.06*nS)
ice=sat(track*sstep(-.48,.75,nS+.45*nM)*.74+crust*sstep(.4,1.4,nM)*.19)
# A handful of irregular alternating shoeprints, no grid; toe and heel have independent depression.
foot=np.zeros((H,W),dtype=np.float32);footrim=foot.copy()
for i in range(13):
    cy=.12+i*.063+rng.uniform(-.012,.012);cx=.77+.07*np.sin(cy*6)+(-1)**i*.022+rng.uniform(-.009,.009)
    ang=-.38+.2*np.sin(i*.71)+rng.uniform(-.12,.12);xx=x-cx;yy=y-cy
    u=xx*np.cos(ang)-yy*np.sin(ang);v=xx*np.sin(ang)+yy*np.cos(ang)
    toe=np.sqrt((u/(.0145+rng.uniform(-.001,.001)))**2+((v+.007)/.017)**2)
    heel=np.sqrt((u/.0105)**2+((v-.015)/.0125)**2)
    d=np.minimum(toe,heel)+.10*nF
    f=(1-sstep(.78,1.15,d))*(.43+.47*rng.random())
    foot=np.maximum(foot,f);footrim=np.maximum(footrim,np.exp(-((d-1.04)/.14)**2)*f)
soot=sat(soot+.36*foot);ice=sat(ice+.22*foot)
# Absolute height in meters, including powder clumps, patterned wind erosion, tire depression and shoe contact.
large=.067*warp(nL,dx,dy)+.043*warp(nM,dx*.7,dy*.65)
h=large+.032*wind*(.16+.84*powder)+.012*wind2*(.22+.78*powder)+.010*nS*(.35+.65*powder)
h+=.0035*nF*(.16+.84*powder)+.0014*nMicro*(.22+.78*powder)
h+=.080*berm-.095*track-.052*foot+.029*footrim
# Natural rounded drift pockets, with different axes and orientations in world space.
for i in range(23):
    cx=rng.uniform(.04,.96);cy=rng.uniform(.04,.96);sx=rng.uniform(.025,.115);sy=rng.uniform(.018,.085);ang=rng.uniform(-np.pi,np.pi)
    Xc=x-cx;Yc=y-cy;u=Xc*np.cos(ang)-Yc*np.sin(ang);v=Xc*np.sin(ang)+Yc*np.cos(ang)
    g=np.exp(-((u/sx)**2+(v/sy)**2))*(.82+.16*sat(nS))
    h+=g*rng.uniform(.025,.11)*(1-.85*track)
# Uneven little snow clods and grains deposited by the wind, not an evenly tiled noise.
clumps=np.zeros_like(h)
for i in range(2300):
    cy=int(rng.integers(0,H));cx=int(rng.integers(0,W))
    if rng.random()>.16+.58*powder[cy,cx]+.45*berm[cy,cx]:continue
    r=float(rng.uniform(1.8,12.0)*(1+.65*berm[cy,cx]))
    ry=r*(.45+float(rng.random()));rx=r*(.55+float(rng.random()))
    k=int(np.ceil(max(rx,ry)*2.7));ya=max(0,cy-k);yb=min(H,cy+k+1);xa=max(0,cx-k);xb=min(W,cx+k+1)
    a=rng.uniform(0,np.pi);xx=X[ya:yb,xa:xb]-cx;yy=Y[ya:yb,xa:xb]-cy
    u=xx*np.cos(a)-yy*np.sin(a);v=xx*np.sin(a)+yy*np.cos(a)
    g=np.exp(-(u*u/(rx*rx)+v*v/(ry*ry)))*(0.84+.16*sat(nF[ya:yb,xa:xb]))
    amplitude=rng.uniform(.003,.020)*(r/6)**.52
    clumps[ya:yb,xa:xb]+=g*amplitude
h+=clumps*(1-.85*ice)
h-=ice*.006*nS
# Granules/ice: tiny rare specular facets and settled particulate with real roughness variation.
rng2=np.random.default_rng(673)
grain=rng2.random((H,W),dtype=np.float32)
microchips=sstep(.965,.998,grain)*sat(.26+.74*crust+.45*ice)
dirt=sat(sstep(.72,.98,grain)*soot*2.5)
# slope normals in world scale
px=10.0/W;py=12.3/H
hy,hx=np.gradient(h,py,px)
nx=-hx.astype(np.float32);ny=-hy.astype(np.float32);nz=np.ones_like(nx)
ln=np.sqrt(nx*nx+ny*ny+nz*nz);nx/=ln;ny/=ln;nz/=ln
# cavity ambient occlusion in concavities: two physical scale neighborhoods
aoc=sat((gaussian_filter(h,5)-h)*17+(gaussian_filter(h,18)-h)*7)
shadow=1-.27*aoc
# roughness-aware cool grazing source + weak localized warmer streetlight
l1=np.array([-.57,-.64,.52]);l1/=np.linalg.norm(l1)
l2=np.array([.72,.38,.58]);l2/=np.linalg.norm(l2)
diff1=sat(nx*l1[0]+ny*l1[1]+nz*l1[2])
diff2=sat(nx*l2[0]+ny*l2[1]+nz*l2[2])
warm=.42*np.exp(-((x-.97)**2/.16+(y-.25)**2/.28))
rough=sat(.91-.53*ice-.26*crust+.09*nF)
base=np.stack([np.full_like(x,.69),np.full_like(x,.75),np.full_like(x,.82)],-1)
base*= (.86+.19*powder-.13*crust-.37*soot+.028*nF+.009*nMicro)[...,None]
base=blend(base,np.array([.33,.30,.27]),(dirt*.43)[...,None])
base=blend(base,np.array([.34,.44,.49]),(ice*.48)[...,None])
cool=np.array([.83,.90,1.0]);warmc=np.array([1.0,.87,.71])
amb=np.array([.53,.59,.68])
shade=amb[None,None,:]+diff1[...,None]*cool[None,None,:]*.47+diff2[...,None]*warm[...,None]*warmc[None,None,:]*.65
rgb=base*shade*shadow[...,None]
# glint against camera facing down: a broad ice reflection and sparse nonuniform crystal highlights.
half=l1+np.array([0,0,1]);half/=np.linalg.norm(half)
spec=sat(nx*half[0]+ny*half[1]+nz*half[2])**(6+46*(1-rough))
rgb+=spec[...,None]*(ice*.055+microchips*.18)[...,None]*np.array([.75,.87,1.0])
rgb+=microchips[...,None]*.075*np.array([.85,.92,1.0])
# Filmic gentle contrast, preserve the blue-grey noir palette and texture visibility.
rgb=sat(rgb)
rgb=np.power(rgb,.92)
# Crystalline fine details remain small, avoid artificial canvas grain.
out=Path(__file__).parent
im=Image.fromarray((rgb*255+.5).astype(np.uint8),'RGB')
im.save(out/'Winter-Snow-Top-Detail.jpg',quality=96,subsampling=0)
Image.frombytes('I;16',(W,H),(norm(h)*65535).astype('<u2').tobytes()).save(out/'snow-height.png')
Image.fromarray((sat(base)*255+.5).astype(np.uint8),'RGB').save(out/'snow-albedo.png')
Image.fromarray((sat(rough)*255+.5).astype(np.uint8),'L').save(out/'snow-roughness.png')
Image.fromarray((np.stack([nx,ny,nz],-1)*127.5+127.5).astype(np.uint8),'RGB').save(out/'snow-normal.png')
print('done',W,H,'height_range_m',float(h.min()),float(h.max()))
