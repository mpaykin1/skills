"""Optional offline BSD-licensed reference analytics, no runtime/model downloads."""
import argparse
import json
import cv2
import numpy as np

def palette(path,roi):
    a=cv2.imread(path)
    if a is None:raise ValueError(path)
    x0,y0,x1,y1=roi or (0,0,a.shape[1],a.shape[0])
    if not (0<=x0<x1<=a.shape[1] and 0<=y0<y1<=a.shape[0]):raise ValueError("Invalid ROI")
    b=a[y0:y1,x0:x1].astype(np.float32)/255
    lab=cv2.cvtColor(b,cv2.COLOR_BGR2LAB)
    return np.asarray([np.median(v,axis=(0,1)) for v in np.array_split(lab,3)])

def main():
    p=argparse.ArgumentParser()
    sub=p.add_subparsers(dest="mode",required=True)
    c=sub.add_parser("colour");c.add_argument("reference");c.add_argument("candidate")
    c.add_argument("--ref-roi");c.add_argument("--candidate-roi")
    v=sub.add_parser("shots");v.add_argument("video")
    a=p.parse_args()
    if a.mode=="colour":
        import colour
        def rect(t):return tuple(map(int,t.split(","))) if t else None
        r=palette(a.reference,rect(a.ref_roi));c=palette(a.candidate,rect(a.candidate_roi))
        d=colour.delta_E(r,c,method="CIE 2000")
        out={"colour_version":colour.__version__,"delta_e00_bands":d.tolist(),
             "note":"Lab median per image band, not pixel-registered perceptual match"}
    else:
        import scenedetect
        from scenedetect import open_video,SceneManager,AdaptiveDetector
        video=open_video(a.video);manager=SceneManager();manager.add_detector(AdaptiveDetector())
        manager.detect_scenes(video=video,show_progress=False)
        cuts=manager.get_scene_list(start_in_scene=True)
        out={"scenedetect_version":scenedetect.__version__,"shots":[[s.get_frames(),e.get_frames()] for s,e in cuts],
             "note":"Shot boundaries only; gradual reveal still needs matched temporal samples"}
    print(json.dumps(out,allow_nan=False))
if __name__=="__main__":main()
