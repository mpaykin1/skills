"""Calculate bounded silhouette corrections for the ORIGINAL 3D mesh.
Input: descriptors from compare_subject.py; output: correction field, not an image or a render.
"""
import argparse
import json
import cv2
import numpy as np
from compare_subject import maskof

def profile(mask):
    rows=[]
    for row in mask:
        x=np.flatnonzero(row)
        rows.append([len(x),(x[0]+x[-1])/2 if len(x) else (len(row)-1)/2])
    return np.asarray(rows,float)

def fit(reference,candidate,max_scale=.25,max_shift=.08):
    a,b=profile(maskof(reference["mask"])),profile(maskof(candidate["mask"]))
    # Normalized x correction, independent of mesh world units.
    scale=np.clip((a[:,0]+1)/(b[:,0]+1),1-max_scale,1+max_scale)
    shift=np.clip((a[:,1]-b[:,1])/32,-max_shift,max_shift)
    smooth=lambda v:cv2.GaussianBlur(v.reshape(-1,1),(1,7),1.2).ravel().tolist()
    return dict(rows=64,width_scale=smooth(scale),center_shift_normalized=smooth(shift),
                mapping="top to bottom, visible silhouette; project to mesh coordinates; recapture required")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("reference");p.add_argument("candidate")
    a=p.parse_args()
    with open(a.reference,encoding="utf-8") as f:r=json.load(f)
    with open(a.candidate,encoding="utf-8") as f:c=json.load(f)
    print(json.dumps(fit(r,c),allow_nan=False))
if __name__=="__main__":main()
