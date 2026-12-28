"""Per-object diagnostic only; frozen source and physical camera. No threshold is art acceptance."""
from pathlib import Path
import math, hashlib,json
import numpy as np
from PIL import Image
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter
P=Path(__file__).resolve().parent;Q=P/'qa';B=P.parent/'drowned-city-reference-round16'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def photo(p):return np.asarray(Image.open(p).convert('RGB')).astype(float)
def radii(pts,shape):
    a=np.array(pts);cnt=a.mean(0);C=np.cov(a.T);va,vec=np.linalg.eigh(C);p=np.array([*cnt,np.log(np.sqrt(va[1]*2)),np.log(np.sqrt(va[0]*2)),np.arctan2(vec[1,1],vec[0,1])])
    def radius(v,z):
        x,y,A,B,th=v;d=z-[x,y];c,s=np.cos(th),np.sin(th);return np.hypot((c*d[:,0]+s*d[:,1])/np.exp(A),(-s*d[:,0]+c*d[:,1])/np.exp(B))
    res=least_squares(lambda p: radius(p,a)-1,p);v=res.x
    Y,X=np.indices(shape);grid=np.column_stack([X.ravel()+.5,Y.ravel()+.5]);return radius(v,grid).reshape(shape),{'center':v[:2].tolist(),'axes':[math.exp(v[2]),math.exp(v[3])],'angleDeg':float(np.rad2deg(v[4])%180),'residRms':float(np.mean(res.fun**2)**.5)}
def scope(p,pts):
    A=photo(p);Y=A@np.array([.2126,.7152,.0722]);r,ell=radii(pts,Y.shape);core=(r>.1)&(r<.62);chapter=(r>.61)&(r<.93)
    lo,hi=np.quantile(Y[core],[.5,.8]);subset=core&(Y>=lo)&(Y<=hi);rgb=np.median(A[subset],axis=0); med=float(np.median(Y[core]))
    return {'sha':sha(p),'ellipse':ell,'corePixels':int(core.sum()),'chapterPixels':int(chapter.sum()),'coreRGB':rgb.tolist(),'coreLuma':float(rgb@[.2126,.7152,.0722]),'coreChromaRG_B':(rgb[:2]-rgb[2]).tolist(),'chapterDarkInkRelativeToCore':float(np.mean(Y[chapter]<med*.56)),'chapterRelativeEdge':float(np.mean(np.abs(gaussian_filter(Y,.55)-gaussian_filter(Y,2.25))[chapter])/max(1,med))}
def qa():
 c=json.loads((Q/'clock-art-contract.json').read_text());pts=json.loads((Q/'projected-clock.json').read_text())['projectedCircle'];ref=B/'private'/'IMG_7683(2).jpeg';assert sha(ref)==c['sourceReference'];art=scope(ref,c['referenceInnerEnamelBoundaryPoints']);baseline=scope(B/'compact-hero.png',pts);out={'reference':art,'immutableR16':baseline}
 for k in ['off','compact','hq','reon']:
    p=Q/(k+'-hero.png')
    if p.exists():out[k]=scope(p,pts)
 for k,s in out.items():
    if k=='reference':continue
    s['absLumaDifferenceToReference']=abs(s['coreLuma']-art['coreLuma']);s['chromaRG_BDistanceToReference']=float(np.linalg.norm(np.array(s['coreChromaRG_B'])-art['coreChromaRG_B']));s['absChapterDifferenceToReference']=abs(s['chapterDarkInkRelativeToCore']-art['chapterDarkInkRelativeToCore']);s['absChapterEdgeDifferenceToReference']=abs(s['chapterRelativeEdge']-art['chapterRelativeEdge'])
 print(json.dumps(out,indent=2));return out
if __name__=='__main__':qa()
