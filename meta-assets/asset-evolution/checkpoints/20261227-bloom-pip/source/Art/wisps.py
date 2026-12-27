"""Long looped outer fibres. The fine continuous nap is already in each asset.
These few longer strands deliberately break the contour at grazing light angles.
"""
from loom import *
def picked(sc,kind,number,length,width,lift=.341,crease=1.,limit=None,segments=13):
    steps=segments+1
    before=0
    choose=[]
    for (label,layer),batch in list(sc.groups.items()):
        if layer!=0:continue
        for v,f in batch:
            if not len(f) or round(v[0,8])!=kind:continue
            a=v[f[:,0],:3]
            area=norm(np.cross(v[f[:,1],:3]-a,v[f[:,2],:3]-a))
            normal=v[f[:,0],3:6]
            if limit is not None:area*=np.clip(limit(a,normal),0.,1.)
            area*=(.254+1.619*(1.-abs(normal[:,1]))**2)
            if area.sum()>.0000001:choose.append((label,v,f,area))
    rates=np.array([w.sum() for _,_,_,w in choose],dtype='f8')
    if len(rates)==0:return
    counts=np.random.multinomial(number,rates/rates.sum())
    for (label,v,f,area),count in zip(choose,counts):
        if count==0:continue
        F=f[np.searchsorted(np.cumsum(area,dtype='f8'),np.random.uniform(0.,area.sum(dtype='f8'),count))]
        x=np.random.dirichlet([1.,1.,1.],count)
        base=np.sum(v[F]*x[...,None],axis=1)
        N=unit(base[:,3:6])
        T=unit(np.cross(N,np.random.randn(count,3)))
        B=unit(np.cross(N,T))
        t=np.linspace(0.,1.,steps)[None,:]
        k=np.random.rand(count,9)
        top=t**.763
        R=length*(.563+1.1*k[:,0:1])
        phi=k[:,1:2]*tau+t*(.755+.794*k[:,2:3])*tau
        omega=9.*t+k[:,3:4]*4.
        curlicue=(.164+.051*k[:,4:5])*crease
        dx=t*(.74-.315*k[:,5:6])+curlicue*(sin(phi)-sin(phi[:,:1]))+.026*sin(omega)
        dy=curlicue*(cos(phi)-cos(phi[:,:1]))+.014*sin(omega*2.7)
        dz=lift*(sin(t*pi*.923)*(.573+.721*k[:,6:7])+.224*sin(phi*1.671)*sin(t*pi)+top**3*k[:,7:8]*.361)-.062
        X=base[:,None,:3]+R[...,None]*(dx[...,None]*T[:,None]+dy[...,None]*B[:,None]+dz[...,None]*N[:,None])
        across=unit(np.cross(np.gradient(X,axis=1),unit(.722*T[:,None]+N[:,None]*.21+B[:,None])))
        thick=width*(.644+.762*k[:,8:9])*(1.-.933*t**4)*.5
        pairs=X[:,:,None,:]+(across*thick[...,None])[:,:,None,:]*np.array([-1.,1.])[None,None,:,None]
        base[:,8]=kind
        base[:,14:17]*=1.083+.161*k[:,4:5]
        base[:,3:6]=N
        out=np.broadcast_to(base[:,None,None,:],(count,steps,2,18)).copy()
        out[...,:3]=pairs
        out[...,17]=.921
        fac=tri_grid(steps,2)[None]+(np.arange(count)[:,None,None]*(2*steps))
        sc.group(label)
        sc.emit(out.reshape(-1,18),fac.reshape(-1,3),1)
        before+=count
    print('Loose ends',sc.name,kind,before,flush=True)
def yarn(sc):
    seed(16976)
    picked(sc,HAIR,632,.0381,.00115,.289,.863,lambda p,n:smooth(.081,.121,norm((p-[0.,-.023,.789])*[1.,1.,.8])))
    picked(sc,COAT,786,.051,.00149,.27,1.091)
    picked(sc,TWINE,256,.043,.00139,.304,.746)
def moss(sc):
    seed(37571)
    def foreground(p,n):
        return (1.-smooth(1.64,4.811,abs(p[:,1])))*smooth(-.81,-.22,p[:,2])*(1.-smooth(1.,2.47,abs(p[:,0])))
    picked(sc,30,9268,.112,.00181,.276,1.021,lambda p,n:.217+.783*foreground(p,n))
    picked(sc,29,5382,.137,.00198,.251,.96,foreground)
    picked(sc,CORD,868,.062,.00151,.24,.91,foreground)
    picked(sc,23,238,.053,.00128,.291,1.,lambda p,n:1.-smooth(1.3,3.,norm(p)))
    picked(sc,39,672,.082,.00161,.283,1.,foreground)
