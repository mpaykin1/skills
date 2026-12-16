"""Threshold sensitivity: score all declared thresholds; never cherry-pick a winner."""
import argparse
import json
import cv2
import numpy as np
from compare_subject import measure, summarize, maskof

def video_frames(path, indices):
    cap=cv2.VideoCapture(path); out=[]
    try:
        for i in indices:
            cap.set(cv2.CAP_PROP_POS_FRAMES,i)
            ok,a=cap.read()
            if not ok: raise ValueError(f"Unreadable frame {i}")
            out.append(a)
    finally:cap.release()
    return out

def sweep(ref_frames,candidate_frames,ref_roi,candidate_roi,thresholds):
    rows=[]
    for t in thresholds:
        r=summarize([measure(a,ref_roi,t) for a in ref_frames])
        c=summarize([measure(a,candidate_roi,t) for a in candidate_frames])
        x,y=maskof(r["mask"]),maskof(c["mask"])
        rows.append(dict(threshold=t,iou=float((x&y).sum()/max(1,(x|y).sum())),
                         reference_self_range=[min(r["shape_iou_to_median"]),max(r["shape_iou_to_median"])]))
    return rows

def main():
    p=argparse.ArgumentParser()
    p.add_argument("reference_video");p.add_argument("candidate_images",nargs="+")
    p.add_argument("--frames",required=True);p.add_argument("--ref-roi",required=True);p.add_argument("--candidate-roi",required=True)
    p.add_argument("--thresholds",default="10,12,14")
    a=p.parse_args();nums=lambda s:tuple(map(int,s.split(",")))
    r=video_frames(a.reference_video,nums(a.frames))
    c=[cv2.imread(f) for f in a.candidate_images]
    if any(v is None for v in c):raise ValueError("Unreadable candidate")
    print(json.dumps(sweep(r,c,nums(a.ref_roi),nums(a.candidate_roi),nums(a.thresholds)),allow_nan=False))
if __name__=="__main__":main()
