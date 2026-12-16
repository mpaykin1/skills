"""Offline frame diagnostics. Numeric proxies only, never a perceptual verdict."""
import argparse
import json
import cv2
import numpy as np

def rect(text):
    v = tuple(map(float, text.split(",")))
    if len(v)!=4 or not all(np.isfinite(v)) or min(v)<0 or min(v[2:])<=0 or v[0]+v[2]>1.000001 or v[1]+v[3]>1.000001:
        raise argparse.ArgumentTypeError("Expected normalized x,y,w,h within [0,1]")
    return v

def read(path, crop):
    a=cv2.imread(path, cv2.IMREAD_COLOR)
    if a is None:
        raise ValueError("Cannot read "+path)
    if crop:
        x,y,w,h=crop
        H,W=a.shape[:2]
        a=a[round(y*H):round((y+h)*H),round(x*W):round((x+w)*W)]
    if min(a.shape[:2])<32:
        raise ValueError("Crop too small")
    return a

def features(a):
    # Keep original framing; normalize height without stretching.
    H,W=a.shape[:2]
    a=cv2.resize(a,(max(32,round(360*W/H)),360),interpolation=cv2.INTER_AREA if H>360 else cv2.INTER_LINEAR)
    lab=cv2.cvtColor(a.astype(np.float32)/255,cv2.COLOR_BGR2LAB)
    L=lab[:,:,0]
    bands=np.array_split(L,3)
    gray=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
    edges=cv2.Canny(gray,35,90)
    return {"aspect":W/H,"lab_mean":lab.mean(axis=(0,1)).tolist(),
            "luminance_percentiles":np.percentile(L,[10,50,90]).tolist(),
            "luminance_bands":[float(b.mean()) for b in bands],
            "edge_bands":[float((b>0).mean()) for b in np.array_split(edges,3)],
            "contrast":float(np.std(L))}

def subject(b):
    if b is None:return None
    x,y,w,h=b
    return {"center":[x+w/2,y+h/2],"width":w,"height":h,"rectangle_area":w*h,"shape_ratio_normalized":w/h}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("reference");p.add_argument("candidate")
    for n in ("ref-crop","candidate-crop","ref-subject","candidate-subject"):
        p.add_argument("--"+n,type=rect)
    a=p.parse_args()
    r=features(read(a.reference,a.ref_crop));c=features(read(a.candidate,a.candidate_crop))
    sr,sc=subject(a.ref_subject),subject(a.candidate_subject)
    out={"reference":r,"candidate":c,"mean_lab_distance":float(np.linalg.norm(np.array(r["lab_mean"])-c["lab_mean"])),
         "luminance_band_abs_error":np.abs(np.array(r["luminance_bands"])-c["luminance_bands"]).tolist(),
         "edge_band_abs_error":np.abs(np.array(r["edge_bands"])-c["edge_bands"]).tolist(),
         "subject_reference":sr,"subject_candidate":sc,"subject_center_error":None if sr is None or sc is None else float(np.linalg.norm(np.array(sr["center"])-sc["center"])),
         "aspect_match":abs(r["aspect"]/c["aspect"]-1)<.05,
         "artistic_verdict":"REQUIRES_VISUAL_REVIEW"}
    print(json.dumps(out,indent=2,allow_nan=False))
if __name__=="__main__":main()
