import subprocess,json,numpy as np
from pathlib import Path
from scipy.optimize import brentq
raw=subprocess.check_output(['node','export.mjs','0']);n=int.from_bytes(raw[:4],'little');h=json.loads(raw[4:4+n]);pos=4+n
def take(dtype,shape):
 global pos
 d=np.dtype(dtype);count=np.prod(shape,dtype=int);x=np.frombuffer(raw,dtype=d,count=count,offset=pos).reshape(shape);pos+=count*d.itemsize;return x
N=h['vertices'];F=h['faces'];rest=take('<f4',(N,3));I=take('<u4',(F,3));w=take('<u4',(N,));lab=take('u1',(N,));take('<u2',(N,4));take('u1',(N,4))
nw=h['weld'];first=np.full(nw,N,int);np.minimum.at(first,w,np.arange(N));W=w[I];p=rest[first].astype(float);L=lab[first]
E=np.unique(np.sort(np.vstack([W[:,[0,1]],W[:,[1,2]],W[:,[2,0]]]),axis=1),axis=0);E=E[E[:,0]!=E[:,1]]
sel=np.isin(L,[1,2,3]);sel[np.unique(w[lab!=L[w]])]=False
seam=np.unique(E[sel[E[:,0]]!=sel[E[:,1]]]);seam=seam[sel[seam]]
scale=h['scale'];d=np.array(h['DIGITS'][0]['p'])*scale;origin=d[1];long=d[3]-d[1];long/=np.linalg.norm(long);X=np.array([-1.,0,0]);axis=X-long*(X@long);axis/=np.linalg.norm(axis);bend=np.cross(axis,long)
axial=(p-origin)@long;radial=(p-origin)@bend;tr=(p-origin)@axis;start=max(0.,axial[seam].max()+.002*scale);hinge=origin+long*start;x=axial-start;allowed=sel&(x>0);R=np.abs(radial[allowed]).max();length=x[allowed].max()
tip=allowed&(L==3)&(x>=np.quantile(x[allowed&(L==3)],.75))
def delta(k,mask):
 sx=x[mask];rr=radial[mask];tt=tr[mask];ang=k*sx;sn=np.sin(ang)[:,None];cs=np.cos(ang)[:,None]
 C=hinge+long*sn/k+bend*(1-cs)/k;B=bend*cs-long*sn
 return C+B*rr[:,None]+axis*tt[:,None]-p[mask]
curvature=brentq(lambda k:np.linalg.norm(delta(k,tip).mean(0))/scale-.0155,1e-4,min(.095/R,np.deg2rad(32)/length),xtol=1e-12)
js=subprocess.check_output(['node','compare.mjs'],input=raw);n=int.from_bytes(js[:4],'little');m=json.loads(js[4:4+n]);o=4+n
assert m['allowed']==allowed.sum() and m['seam']==len(seam) and m['tip']==tip.sum() and abs(m['curvature']-curvature)<1e-10
out=[]
for phase in h['frames']:
 M=take('<f4',(4,4)).T;wr=take('<f4',(N,3));take('<f4',(N,3));q=wr[first].astype(float);q[allowed]+=delta(curvature*phase*phase*(3-2*phase),allowed)@M[:3,:3].T;q=q[w].astype('f4');j=np.frombuffer(js,'<f4',N*3,offset=o).reshape(N,3);o+=N*3*4
 err=np.max(np.abs(q-j));assert err<=1.2e-7 and np.array_equal(j[~allowed[w]],wr[~allowed[w]])
 out.append({'phase':phase,'maxError':float(err),'exactVertices':int(np.all(q==j,axis=1).sum()),'protectedExact':True})
assert o==len(js)
Path('js-equivalence.json').write_text(json.dumps({'status':'PASS_NUMERIC_EQUIVALENCE','sourceSHA':h['sha'],'meta':m,'frames':out,'scope':'JS reusable candidate reproduces validated Python left source arc positions; native BVH proof separate, no browser or game release'},indent=2))
print(m,out)
