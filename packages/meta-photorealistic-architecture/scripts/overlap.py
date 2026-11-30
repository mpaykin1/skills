import argparse,json
from pathlib import Path
import cv2
import numpy as np

def run(video,out,step=8):
    out.mkdir(parents=True,exist_ok=False)
    frames=out/'images';frames.mkdir()
    cap=cv2.VideoCapture(str(video)); fps=cap.get(cv2.CAP_PROP_FPS)
    if fps<=0: raise ValueError('invalid fps')
    sift=cv2.SIFT_create(nfeatures=3000); bf=cv2.BFMatcher(); rows=[]; feats=[]; i=0
    try:
        while True:
            ok,im=cap.read()
            if not ok: break
            if i%step==0:
                name=f'frame-{i:06d}.png'; gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); k,d=sift.detectAndCompute(gray,None)
                if not cv2.imwrite(str(frames/name),im): raise OSError(name)
                rows.append({'name':name,'frame':i,'seconds':i/fps,'features':len(k)});feats.append((k,d))
            i+=1
    finally:cap.release()
    if len(rows)<3: raise RuntimeError('At least three frames required')
    pairs=[]
    for a in range(len(rows)):
        for b in range(a+1,min(a+3,len(rows))):
            ka,da=feats[a];kb,db=feats[b]; n=f=h=0
            if da is not None and db is not None and min(len(da),len(db))>=8:
                ab={m.queryIdx:m.trainIdx for pair in bf.knnMatch(da,db,k=2) if len(pair)==2 for m,q in [pair] if m.distance<.75*q.distance}
                ba={m.queryIdx:m.trainIdx for pair in bf.knnMatch(db,da,k=2) if len(pair)==2 for m,q in [pair] if m.distance<.75*q.distance}
                matches=[(x,y) for x,y in ab.items() if ba.get(y)==x];n=len(matches)
                if n>=8:
                    x=np.float32([ka[j].pt for j,k in matches]);y=np.float32([kb[k].pt for j,k in matches]); _,fm=cv2.findFundamentalMat(x,y,cv2.FM_RANSAC,1.5,.999);_,hm=cv2.findHomography(x,y,cv2.RANSAC,2.5)
                    f=int(np.count_nonzero(fm)) if fm is not None else 0;h=int(np.count_nonzero(hm)) if hm is not None else 0
            pairs.append({'a':rows[a]['name'],'b':rows[b]['name'],'mutual':n,'fundamental_inliers':f,'homography_inliers':h,'candidate':f>=35 and f/max(n,1)>=.5,'planar_or_rotation_warning':f>0 and h>=.85*f})
    data={'frames':rows,'pairs':pairs,'note':'Image overlap only; not camera registration or scale. Reflective features not masked.'};(out/'overlap.json').write_text(json.dumps(data,indent=2));return data
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('video',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--step',type=int,default=8);a=p.parse_args()
    if a.step<1:p.error('step must be positive')
    d=run(a.video,a.out,a.step);print(len(d['frames']),len(d['pairs']),sum(x['candidate'] for x in d['pairs']))
