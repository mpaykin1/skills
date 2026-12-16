"""Original offline XPBD distance-constraint robe solver, not Blender's XPBD module."""
import argparse, json, base64
import numpy as np
from pathlib import Path

def bake(mesh, frames=32):
    rest=np.asarray(mesh["position"],dtype=np.float64).reshape(-1,3)
    tris=np.asarray(mesh["index"],dtype=np.int32).reshape(-1,3)
    edges=np.unique(np.sort(np.concatenate((tris[:,[0,1]],tris[:,[1,2]],tris[:,[2,0]])),axis=1),axis=0)
    i,j=edges.T
    L=np.linalg.norm(rest[i]-rest[j],axis=1)
    valid=L>1e-7;i=i[valid];j=j[valid];L=L[valid]
    y=rest[:,1];u=np.clip(y/max(y),0,1)
    inv=np.clip((.80-u)/.40,0,1)**2
    degree=np.bincount(np.r_[i,j],minlength=len(rest))
    p=rest.copy();v=np.zeros_like(p)
    dt=1/120; stride=15; alpha=2e-7/dt**2
    out=[]
    # Warm up 2 cycles, then sample a 4-second cyclic wind input at 8Hz.
    for step in range(stride*frames*3+1):
        t=step*dt; old=p.copy()
        wind=np.column_stack((.60*np.sin(t*np.pi/2+rest[:,2]*4),-.10*np.ones(len(rest)),.74*np.sin(t*np.pi/2+rest[:,0]*3+.9)))
        force=wind*inv[:,None]-13*(p-rest)
        p+=v*dt+force*dt*dt
        lam=np.zeros(len(i))
        for _ in range(5):
            diff=p[i]-p[j];length=np.maximum(np.linalg.norm(diff,axis=1),1e-9)
            dl=(-length+L-alpha*lam)/(inv[i]+inv[j]+alpha)
            # Jacobi relaxation and valence scaling keep the cloth stable.
            dl*=.65/np.maximum(degree[i],degree[j]);lam+=dl
            corr=(dl/length)[:,None]*diff
            dx=np.zeros_like(p)
            np.add.at(dx,i,corr*inv[i,None]);np.add.at(dx,j,-corr*inv[j,None])
            p+=dx
            delta=p-rest;mag=np.linalg.norm(delta,axis=1)
            bound=.032*inv
            p=rest+delta*np.minimum(1,bound/np.maximum(mag,1e-12))[:,None]
        v=(p-old)/dt*.92
        if step>=stride*frames*2 and step%stride==0 and len(out)<frames+1:out.append((p-rest).copy())
    a=np.stack(out)
    # Correct small residual loop drift smoothly, while holding endpoints identical.
    drift=a[-1]-a[0]
    for k in range(len(a)):a[k]-=drift*(k/frames)
    a=a[:-1];unit=.00035
    raw=np.clip(np.round(a/unit),-127,127).astype(np.int8)
    length=np.linalg.norm(a[:,i]-a[:,j]+rest[i]-rest[j],axis=2)
    err=np.abs(length-L)/L
    print("XPBD",len(rest),"vertices",len(i),"edges",frames,"frames","max displacement",float(np.max(np.linalg.norm(a,axis=2))),"p95 edge strain",float(np.quantile(err,.95)))
    assert np.isfinite(a).all() and np.max(np.linalg.norm(a,axis=2))<.034
    return {"kind":"offline XPBD constrained wind; custom solver","vertices":len(rest),"frames":frames,"fps":8,"unit":unit,"data":base64.b64encode(raw.tobytes()).decode()}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("mesh");p.add_argument("output");a=p.parse_args()
    r=bake(json.loads(Path(a.mesh).read_text(encoding="utf8")))
    Path(a.output).write_text(json.dumps(r,separators=(",",":")),encoding="utf8")
