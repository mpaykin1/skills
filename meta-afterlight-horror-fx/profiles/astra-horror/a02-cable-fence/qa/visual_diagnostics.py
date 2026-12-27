"""Descriptive matched-image diagnostics: spatial contrast, scale, detail density.
No aesthetic score, no image-generation replacement, no automatic PASS.
Use predeclared normalized semantic masks and matched camera; preserve source.
"""
from pathlib import Path
import json,hashlib,sys
import numpy as np
from PIL import Image,ImageFilter
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def luminance(p,w=240,h=135):
    im=Image.open(p).convert("RGB").resize((w,h),Image.Resampling.LANCZOS)
    a=np.asarray(im,dtype=np.float64)/255;return a@np.array([.2126,.7152,.0722])
def summary(y):
    gx=np.abs(np.diff(y,axis=1));gy=np.abs(np.diff(y,axis=0))
    low=np.asarray(Image.fromarray(np.float32(y)*255).convert("L").filter(ImageFilter.GaussianBlur(3)),float)/255
    high=y-low
    return {"mean_luma":float(y.mean()),"luma_std":float(y.std()),"coarse_luma_std":float(low.std()),"fine_luma_rms":float(np.sqrt(np.mean(high**2))),"edge_density_0p045":float((np.sum(gx>.045)+np.sum(gy>.045))/(gx.size+gy.size))}
def regions(y):
    return {f"row{r+1}-col{c+1}":summary(y[r*45:(r+1)*45,c*80:(c+1)*80]) for r in range(3) for c in range(3)}
def crop(y,b):
    if len(b)!=4 or not 0<=b[0]<b[2]<=1 or not 0<=b[1]<b[3]<=1:raise ValueError("bad region")
    h,w=y.shape;box=y[int(b[1]*h):int(np.ceil(b[3]*h)),int(b[0]*w):int(np.ceil(b[2]*w))]
    if min(box.shape)<3:raise ValueError("tiny semantic region")
    return box
def compare(ref,candidate,masks=()):
    a,b=luminance(ref),luminance(candidate)
    out={"reference_sha256":sha(ref),"candidate_render_sha256":sha(candidate),"scope":"resized sRGB Rec709 descriptive image diagnostics; reference art vs native frame; no physical light inference or parity score",
         "global":{"reference":summary(a),"candidate":summary(b)},"grid":{"reference":regions(a),"candidate":regions(b)},"semantic":[]}
    for m in masks:
        out["semantic"].append({"id":m["id"],"reference":summary(crop(a,m["reference_bbox"])),"candidate":summary(crop(b,m["candidate_bbox"]))})
    return out
if __name__=="__main__":
    if len(sys.argv) not in (3,4):raise SystemExit("usage: visual_diagnostics.py ref.png native.png [frozen-contract.json]")
    masks=json.loads(Path(sys.argv[3]).read_text()).get("semantic_regions",[]) if len(sys.argv)==4 else []
    print(json.dumps(compare(sys.argv[1],sys.argv[2],masks),ensure_ascii=False,indent=2))
