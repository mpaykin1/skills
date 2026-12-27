"""Parametric soft sculpture tools. Run inside a clean Blender 5.2 process."""
import math, os, sys, struct, random, time
from pathlib import Path
from math import pi, tau, sqrt
import numpy as np
from numpy import cos,sin,exp
import bpy
from mathutils import Matrix
root=Path(__file__).resolve().parent.parent
os.chdir(root)
os.makedirs('Work',exist_ok=True)
FELT,LAWN,WALK,TWINE,LINEN,COTTON,WOOD,SKIN,BRASS,WATER,GRASS,FLOWER,TREE,HAIR,SAIL,COAT,CORD,LAMP,BANK,RAIL=range(20)
def seed(v):
    np.random.seed(v)
    random.seed(v)
seed(8413)
rnd=random.uniform
rand=random.random
pick=random.choice
v3=lambda *a: np.stack(np.broadcast_arrays(*a),axis=-1)
def rgb(h):
    if isinstance(h,str): return np.array(bytes_to_rgb(h),dtype=float)/255
    return np.asarray(h,dtype=float)
def bytes_to_rgb(h):
    return list(bytes.fromhex(h.replace('#','')))
def mix(a,b,t):return np.array(a)*(1-t)+np.array(b)*t
def grade(a,b,t):return mix(rgb(a),rgb(b),np.asarray(t)[...,None])
def ease(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)
def smooth(a,b,v): return ease((v-a)/(b-a))
def unit(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-12)
def norm(x):return np.linalg.norm(x,axis=-1)
def spow(x,p):return np.sign(x)*np.abs(x)**p
def rotate(ax=0.,ay=0.,az=0.):
    c,s=cos(ax),sin(ax)
    rx=np.array([[1.,0,0],[0,c,-s],[0,s,c]])
    c,s=cos(ay),sin(ay)
    ry=np.array([[c,0.,s],[0,1,0],[-s,0,c]])
    c,s=cos(az),sin(az)
    rz=np.array([[c,-s,0],[s,c,0],[0,0,1.]])
    return rz@ry@rx
def respline(ctrl,t,closed=False):
    """Catmull-Rom spline, key indices at integral t."""
    pts=np.asarray(ctrl,dtype=float)
    t=np.asarray(t,dtype=float)
    k=np.floor(t).astype(np.int32)
    f=t-k
    if pts.ndim>1:f=f[...,None]
    sample=lambda j:pts[(j % len(pts)) if closed else np.clip(j,0,len(pts)-1)]
    a,b,c,d=sample(k-1),sample(k),sample(k+1),sample(k+2)
    return b+.5*f*((-a+c)+f*((2*a-5*b+4*c-d)+f*(-a+3*b-3*c+d)))
def spline(ctrl,n=32,closed=False):
    return respline(ctrl,np.linspace(0,len(ctrl)-(0 if closed else 1),n),closed)
def basis(path,guide=None):
    tan=unit(np.gradient(path,axis=0))
    if guide is None:
        a=np.eye(3)[np.argmin(abs(tan[0]))]
    else:a=np.asarray(guide,dtype=float)
    right=[]
    # Parallel transport prevents sudden flips around bends.
    for t in tan:
        a=a-t*np.dot(t,a)
        a=a/max(np.linalg.norm(a),1e-12)
        right.append(a)
    right=np.array(right)
    return right, np.cross(tan,right),tan
def distances(path):return np.r_[0.,np.cumsum(norm(np.diff(path,axis=0)))]
def tri_grid(n,m):
    # Vertices run along columns first, then rows.
    a=(np.arange(n-1,dtype='i')[:,None]*m+np.arange(m-1,dtype='i')[None,:]).ravel()
    return np.stack((a,a+1,a+m,a+1,a+m+1,a+m),axis=1).reshape((-1,3))
def normal_grid(x,loop):
    d=np.gradient(x,axis=1)
    if loop: d[:,0]=d[:,-1]=(x[:,1]-x[:,-2])*.5
    n=unit(np.cross(d,np.gradient(x,axis=0)))
    return n
def wobble(x,rate=1.,p=0):
    u,v,w=np.moveaxis(x*rate,-1,0)
    return (.39*sin(u*1.83+v*.74+p)*cos(w*1.67+v*1.16)+.29*cos(v*2.+w*1.25+u*1.27-p)+.22*cos(u*3.-v*2.77+w*1.22+p*1.6)+.15*sin(u*5.83+v*4.+w*2.24)+.12*sin(v*6.22+w*5.65-p)+.09*cos(u*9.27+v*5.34-w*7.8+p))
def fleecy(x,amount,rate,phase=0.,loop=True):
    if not amount:return x
    return x+normal_grid(x,loop)*(amount*wobble(x,rate,phase))[...,None]

class Loom:
    def __init__(self,name):
        self.name=name
        self.groups={}
        self.pivots={}
        self.group('Scene')
    def group(self,name,pivot=None):
        self.key=name
        if pivot is not None:self.pivots[name]=np.array(pivot)
        if name not in self.pivots:self.pivots[name]=np.zeros(3)
    def emit(self,v,f,layer=0):
        k=(self.key,layer)
        self.groups.setdefault(k,[]).append((np.ascontiguousarray(v,np.float32),np.ascontiguousarray(f,np.int32)))
    def grid(self,x,col,k=0,size=.30,uv=None,normals=None,loop=True,nap=None,layer=0,phase=None,flip=False,open=1.,sun=1.):
        x=np.asarray(x)
        n,m=x.shape[:2]
        ns=normal_grid(x,loop) if normals is None else normals
        if uv is None:
            dx=np.mean(norm(np.diff(x,axis=1)),axis=0)
            dy=np.mean(norm(np.diff(x,axis=0)),axis=1)
            uv=np.stack(np.meshgrid(np.r_[0,np.cumsum(dx)],np.r_[0,np.cumsum(dy)]),-1)
        phase=np.random.rand(2)*.37 if phase is None else phase
        v=np.zeros((n,m,18),np.float32)
        v[...,:3]=x
        v[...,3:6]=(-ns if flip else ns)
        v[...,6:8]=uv+phase
        v[...,8]=k
        v[...,9]=size
        v[...,10]=open
        v[...,11]=sun
        v[...,14:17]=rgb(col)
        v[...,17]=1.
        v=v.reshape((-1,18))
        f=tri_grid(n,m)
        if flip:f=f[:,::-1]
        self.emit(v,f,layer)
        if nap:
            self.curl(v,f,**nap)
        return v,f
    def puff(self,c,r,col,k=0,size=.27,steps=24,rows=None,power=1.,flat=None,rot=None,bump=.0,rate=None,taper=0.,bend=(0.,0.),nap=None,shape=None,**kw):
        """Pinched and rolled wool forms. The latitude exponent softens the corners."""
        r=np.broadcast_to(np.asarray(r),(3,))
        if rows is None:rows=int(steps*.64)+1
        u=np.linspace(0,tau,steps+1)[None,:]
        v=np.linspace(-pi/2+.0005,pi/2-.0005,rows+1)[:,None]
        p2=power if flat is None else flat
        z=spow(sin(v),power)
        w=spow(cos(v),power)*(1-z*taper)
        x=v3(spow(cos(u),p2)*w, spow(sin(u),p2)*w,z)*r
        x[...,0]+=bend[0]*z**2
        x[...,1]+=bend[1]*z**2
        if shape:x=shape(x,u,v)
        if rot is not None:x=x@rot.T
        x+=np.asarray(c)
        x=fleecy(x,bump,rate or 2./max(.01,float(np.mean(r))),random.random()*4)
        return self.grid(x,col,k,size,nap=nap,**kw)
    def tube(self,path,r,col,k=3,size=.18,sides=9,aspect=1.,guide=None,twist=0.,cap=True,nap=None,bump=.0,rate=32,**kw):
        path=np.array(path,dtype=float)
        rs=np.broadcast_to(np.asarray(r),len(path))
        r1,r2,t=basis(path,guide)
        u=np.linspace(0,tau,sides+1)[None,:]
        theta=u+np.broadcast_to(np.asarray(twist),len(path))[:,None]
        z=np.asarray(aspect)
        offset=(cos(theta)[...,None]*r1[:,None,:]+sin(theta)[...,None]*r2[:,None,:]*z.reshape(-1,1,1))
        x=path[:,None,:]+rs[:,None,None]*offset
        uv=v3(u*rs.mean(),distances(path)[:,None])
        if cap:
            starts=path[0]-t[0]*rs[0]*.77
            ends=path[-1]+t[-1]*rs[-1]*.77
            x=np.concatenate(((starts+.025*rs[0]*offset[0])[None],x,(ends+.025*rs[-1]*offset[-1])[None]))
            uv=np.concatenate(((uv[0]-[0,rs[0]])[None],uv,(uv[-1]+[0,rs[-1]])[None]))
        x=fleecy(x,bump,rate,random.random()*5)
        return self.grid(x,col,k,size,uv=uv,nap=nap,**kw)
    def cord(self,path,r,col,k=3,size=.12,turn=None,count=3,sides=7,guide=None,nap=None,**kw):
        """Several plies of thread spiral around one core. Give the ends a slight curl."""
        path=np.asarray(path)
        a,b,t=basis(path,guide)
        rs=np.broadcast_to(np.asarray(r),len(path))
        mean=rs.mean()
        if turn is None:turn=mean*11.
        angle=distances(path)*(tau/turn)+random.random()*tau
        color=rgb(col)
        self.tube(path,rs*.62,color*.87,k,size,sides=6,**kw)
        for j in range(count):
            th=angle+j*tau/count
            ply=path+(a*cos(th)[:,None]+b*sin(th)[:,None])*(rs[:,None]*.53)
            self.tube(ply,rs*(.565 if count==3 else .50),color*rnd(.935,1.073),k,size,sides=sides,nap=nap,**kw)
    def curl(self,v,f,density=2000,length=.033,width=.0017,lift=.25,steps=7,fuzz=.22,border=0.,mask=None,amount=None):
        """Place short, kinked ribbons on real triangle faces, in the local tangent plane."""
        xyz=v[:,:3]
        area=.5*norm(np.cross(xyz[f[:,1]]-xyz[f[:,0]],xyz[f[:,2]]-xyz[f[:,0]])).astype('f8')
        if mask is not None:area*=mask(xyz[f[:,0]],v[f[:,0],3:6])
        if border:area*=1.+border*(1.-np.abs(v[f[:,0],4]))**4
        tot=area.sum()
        if tot<1e-8:return
        n=int(density*tot+random.random()) if amount is None else amount
        if n<1:return
        # Bounds memory even when a foreground surface has very dense nap.
        faces=f[np.searchsorted(np.cumsum(area),np.random.random(n)*tot)]
        for first in range(0,n,24000):
            subset=faces[first:first+24000]
            j=len(subset)
            u=np.random.rand(j,1)
            t=np.random.rand(j,1)
            u,t=np.where(u+t>1,1-u,u),np.where(u+t>1,1-t,t)
            sample=v[subset[:,0]]*(1-u-t)+v[subset[:,1]]*u+v[subset[:,2]]*t
            P=sample[:,:3]
            N=unit(sample[:,3:6])
            T=unit(np.cross(N,np.random.randn(j,3)))
            B=np.cross(N,T)
            row=np.linspace(0,1,steps+1)[None,:]
            r=np.random.rand(j,9)
            L=length*np.clip(np.exp(.40*np.random.randn(j,1)),.34,2.4)
            A=r[:,0:1]*tau
            freq=pi*(1.25+r[:,1:2]*2.65)
            fly=r[:,2:3]**3
            rng=r[:,3:4]
            curve=r[:,4:5]*tau
            dx=(row-.40)*(.53+.42*rng)+.105*(sin(row*freq+curve)-sin(curve))
            dy=.145*(cos(row*freq+A)-cos(A))+.11*sin(row*pi*1.75+curve)
            dz=-.032+lift*(sin(row*pi*(1.11-.5*fly))*(.48+.63*rng)+.29*row*fly+.26*sin(row*freq)*sin(pi*row))
            X=P[:,None,:]+L[...,None]*(dx[...,None]*T[:,None,:]+dy[...,None]*B[:,None,:]+dz[...,None]*N[:,None,:])
            X+=np.random.randn(*X.shape)*L[...,None]*.014
            # Ribbons use a radial cross section distributed between longitudinal and tuft normals.
            cross=unit(np.cross(unit(np.gradient(X,axis=1)),unit(np.random.randn(j,1,3))))
            thick=width*(.58+.77*r[:,5:6])*(1.-row**4*.89)*.5
            pairs=X[:,:,None,:]+(cross*thick[...,None])[:,:,None,:]*np.array([-1.,1.])[None,None,:,None]
            sample[:,3:6]=unit(N+np.random.randn(j,3)*.17)
            sample[:,14:17]*=np.clip(1.+np.random.randn(j,1)*fuzz+.05,.6,1.57)
            outs=np.broadcast_to(sample[:,None,None,:],(j,steps+1,2,18)).copy()
            outs[...,:3]=pairs
            outs[...,17]=np.broadcast_to(r[:,6:7,None],(j,steps+1,2))
            strips=tri_grid(steps+1,2)
            ff=strips[None]+(np.arange(j)*2*(steps+1))[:,None,None]
            self.emit(outs.reshape(-1,18),ff.reshape(-1,3),1)
    def joined(self):
        for (key,layer),batch in self.groups.items():
            delta=0
            fs,vs=[],[]
            for v,f in batch:
                vs.append(v)
                fs.append(f+delta)
                delta+=len(v)
            yield key,layer,self.pivots[key],np.concatenate(vs),np.concatenate(fs)
    def export(self,target=None):
        target=target or Path('Work')/(self.name+'.raw')
        with open(target,'wb') as io:
            io.write(struct.pack('<4sI',b'LOM1',len(self.groups)))
            total=0
            for key,layer,pivot,v,f in self.joined():
                assert len(key)<48 and np.isfinite(v).all(),key
                io.write(struct.pack('<48sIIIfff',key.encode('ascii'),len(v),len(f),layer,*pivot))
                v.astype('<f4',copy=False).tofile(io)
                f.astype('<u4',copy=False).tofile(io)
                total+=len(f)
        print('LOOM',self.name,len(self.groups),total,flush=True)
