"""Localized dark-subject diagnostics on actual image/video frames; never automatic artistic approval."""
import argparse
import base64
import json
from pathlib import Path
import cv2
import numpy as np

LEVELS = [.1, .2, .35, .5, .65, .8, .9]

def measure(frame, roi, threshold=12):
    H,W=frame.shape[:2]
    x0,y0,x1,y1=roi
    if not (0<=x0<x1<=W and 0<=y0<y1<=H and x1-x0>=24 and y1-y0>=24):
        raise ValueError("Invalid pixel ROI")
    a=frame[y0:y1,x0:x1]
    p=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(float)
    # Explicit surrounding strips are only valid for smooth backgrounds without other subjects.
    nside=max(3,round(p.shape[1]*.15))
    bg=(np.median(p[:,:nside],axis=1)+np.median(p[:,-nside:],axis=1))/2
    d=bg[:,None]-p
    n,l,st,cen=cv2.connectedComponentsWithStats((d>threshold).astype("uint8"))
    if n<2: raise ValueError("No subject at the declared threshold")
    k=1+np.argmax(st[1:,4])
    x,y,w,h,area=map(int,st[k]); m=l==k
    if w<3 or h<8 or x==0 or y==0 or x+w==p.shape[1] or y+h==p.shape[0]:
        raise ValueError("Subject unresolved or touches ROI edge; adjust annotation")
    widths=[]; centers=[]; contrast=[]; edges=[]
    for t in LEVELS:
        j=round(y+(h-1)*t); xx=np.flatnonzero(m[j])
        widths.append(len(xx)/w)
        centers.append(float((xx.mean()-x)/w) if len(xx) else None)
        contrast.append(float(np.median(d[j,xx])) if len(xx) else None)
        if len(xx)>3 and .2<=t<=.8:
            peak=np.percentile(d[j,xx],80)
            # Limit gradient estimate to near the selected component, not distant terrain.
            q=d[j,max(0,xx[0]-5):min(p.shape[1],xx[-1]+6)]
            edges.append(float(((q>peak*.1).sum()-(q>peak*.9).sum())/2))
    mask=cv2.resize(m[y:y+h,x:x+w].astype("uint8"),(32,64),interpolation=cv2.INTER_NEAREST)
    return dict(resolution=[W,H],bbox=[x+x0,y+y0,w,h],ratio=w/h,
        center=[float((cen[k][0]+x0)/W),float((cen[k][1]+y0)/H)],height=h/H,width=w/W,
        contrast=float(np.median(d[m])),width_profile=widths,center_profile=centers,
        contrast_profile=contrast,edge_px=float(np.median(edges)) if edges else None,
        mask=base64.b64encode(np.packbits(mask.ravel()).tobytes()).decode())

def maskof(s):
    return np.unpackbits(np.frombuffer(base64.b64decode(s),dtype=np.uint8)).reshape(64,32).astype(bool)

def summarize(seq):
    masks=[maskof(v["mask"]) for v in seq]
    med=np.median(masks,axis=0)>.5
    def median(k):return np.median(np.asarray([v[k] for v in seq],dtype=float),axis=0).tolist()
    def iou(a,b):return float((a&b).sum()/max(1,(a|b).sum()))
    out={k:median(k) for k in ("ratio","center","height","width","contrast","width_profile","center_profile","contrast_profile","edge_px")}
    out["mask"]=base64.b64encode(np.packbits(med.ravel()).tobytes()).decode()
    out["shape_iou_to_median"]=[iou(m,med) for m in masks]
    out["center_span"]=(np.ptp(np.array([v["center"] for v in seq]),axis=0)).tolist()
    out["frame_count"]=len(seq)
    return out

def compare(r,c):
    a,b=maskof(r["mask"]),maskof(c["mask"])
    return dict(shape_iou=float((a&b).sum()/max(1,(a|b).sum())),
        ratio_delta=c["ratio"]-r["ratio"],height_relative_error=c["height"]/r["height"]-1,
        width_relative_error=c["width"]/r["width"]-1,
        screen_center_error=np.subtract(c["center"],r["center"]).tolist(),
        contrast_delta=c["contrast"]-r["contrast"],
        width_profile_mae=float(np.mean(np.abs(np.subtract(c["width_profile"],r["width_profile"])))),
        contrast_profile_mae=float(np.mean(np.abs(np.subtract(c["contrast_profile"],r["contrast_profile"])))),
        edge_px_delta=c["edge_px"]-r["edge_px"], temporal_center_span_reference=r["center_span"],
        temporal_center_span_candidate=c["center_span"], verdict="VISUAL_REVIEW_REQUIRED")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("images",nargs="*");p.add_argument("--video");p.add_argument("--frames",default="0")
    p.add_argument("--roi",required=True,help="x0,y0,x1,y1 pixel coordinates in UI-free local region")
    p.add_argument("--threshold",type=float,default=12)
    p.add_argument("--reference-descriptor");p.add_argument("--save-descriptor")
    a=p.parse_args();roi=tuple(map(int,a.roi.split(",")));seq=[]
    for path in a.images:
        frame=cv2.imread(path)
        if frame is None:raise ValueError(path)
        seq.append(measure(frame,roi,a.threshold))
    if a.video:
        cap=cv2.VideoCapture(a.video)
        for index in map(int,a.frames.split(",")):
            cap.set(cv2.CAP_PROP_POS_FRAMES,index);ok,frame=cap.read()
            if not ok:raise ValueError("Cannot read frame "+str(index))
            seq.append(measure(frame,roi,a.threshold))
        cap.release()
    if not seq:raise ValueError("No frames")
    out=summarize(seq)
    if a.save_descriptor:Path(a.save_descriptor).write_text(json.dumps(out,allow_nan=False),encoding="utf-8")
    if a.reference_descriptor:out=compare(json.loads(Path(a.reference_descriptor).read_text(encoding="utf-8")),out)
    print(json.dumps(out,allow_nan=False))
if __name__=="__main__":main()
