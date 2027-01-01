#!/usr/bin/env python3
"""Extract visible silhouette landmarks from a user-supplied character sketch."""
import argparse,json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
def analyze(path):
    im=Image.open(path).convert("RGBA"); im.thumbnail((768,768))
    rgba=np.asarray(im).astype(np.float32)/255
    rgb=rgba[:,:,:3]*rgba[:,:,3:]+(1-rgba[:,:,3:])
    gray=rgb@np.array([.299,.587,.114]);H,W=gray.shape
    border=np.concatenate((gray[:4].ravel(),gray[-4:].ravel(),gray[:,:4].ravel(),gray[:,-4:].ravel()))
    bg=np.quantile(border,.65);chroma=rgb.max(axis=2)-rgb.min(axis=2)
    ink=(bg-gray>max(.075,bg*.12))|((bg-gray>.028)&(chroma>.17))
    silhouette=ndimage.binary_fill_holes(ndimage.binary_closing(ink,iterations=2))
    labels,count=ndimage.label(silhouette); sizes=np.bincount(labels.ravel()); sizes[0]=0
    if not count or sizes.max()<120: raise ValueError("No legible foreground silhouette")
    keep=sizes>=max(30,.008*sizes.max());keep[0]=False;silhouette=keep[labels]
    yy,xx=np.nonzero(silhouette);x0,x1=np.quantile(xx,[.01,.99]);y0,y1=np.quantile(yy,[.01,.99]);w=max(1,x1-x0);h=max(1,y1-y0)
    bands=[]
    for q in np.linspace(.015,.985,49):
        y=int(y0+h*q);r=np.flatnonzero(silhouette[max(0,y-2):min(H,y+3)].any(axis=0))
        if len(r)>2:
            a,b=np.quantile(r,[.015,.985]);bands.append([round(float(q),4),round(float((a-x0)/w),4),round(float((b-x0)/w),4)])
    yc,xc=np.nonzero(silhouette & ~ndimage.binary_erosion(silhouette,iterations=1))
    step=max(1,len(xc)//1500);outline=np.column_stack(((xc[::step]-x0)/w,(yc[::step]-y0)/h))
    return dict(source=Path(path).name,aspect=round(float(w/h),5),bounds=[round(float(x),1) for x in (x0,y0,x1,y1)],bands=bands,edge_samples=np.round(outline,4).tolist())
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("image");p.add_argument("--output");a=p.parse_args();result=json.dumps(analyze(a.image),ensure_ascii=False,separators=(",",":"))
    if a.output: Path(a.output).write_text(result)
    else: print(result)
