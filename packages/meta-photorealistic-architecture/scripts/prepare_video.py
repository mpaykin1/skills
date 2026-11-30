import argparse, json, subprocess, sys
from pathlib import Path
import cv2

def prepare(video, out, count=8):
    out.mkdir(parents=True, exist_ok=True)
    cap=cv2.VideoCapture(str(video))
    n=int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); fps=cap.get(cv2.CAP_PROP_FPS)
    if n<1 or not fps>0: raise RuntimeError('Invalid video metadata')
    rows=[]
    try:
        for i in range(min(count,n)):
            start=i*n//min(count,n); end=(i+1)*n//min(count,n)
            best=None
            for j in sorted({start+(end-start-1)*k//4 for k in range(5)}):
                cap.set(cv2.CAP_PROP_POS_FRAMES,j); ok,im=cap.read()
                if not ok: continue
                gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
                score=float(cv2.Laplacian(gray,cv2.CV_64F).var())
                if best is None or score>best[0]: best=(score,j,im)
            if best is None: continue
            score,j,im=best; p=out/f'frame-{i:02d}.png'
            if not cv2.imwrite(str(p),im): raise RuntimeError(f'Cannot write {p}')
            rows.append({'file':p.name,'frame':j,'seconds':j/fps,'sharpness':score})
    finally: cap.release()
    if not rows: raise RuntimeError('No decodable frames')
    (out/'frames.json').write_text(json.dumps(rows,indent=2))
    return rows

def main():
    p=argparse.ArgumentParser(); p.add_argument('video',type=Path); p.add_argument('--out',type=Path,required=True); p.add_argument('--count',type=int,default=8); p.add_argument('--location-root',type=Path); p.add_argument('--python',default=sys.executable); p.add_argument('--reconstruct',action='store_true'); a=p.parse_args()
    if not 1<=a.count<=32: p.error('count must be 1..32')
    rows=prepare(a.video,a.out,a.count)
    if a.reconstruct:
        if not a.location_root: p.error('--location-root required')
        script=a.location_root/'scripts'/'build_location.py'
        if not script.is_file(): raise RuntimeError('Location skill script missing')
        for row in rows:
            dest=a.out/(Path(row['file']).stem+'.html')
            if dest.exists(): raise RuntimeError(f'Output exists: {dest}')
            subprocess.run([a.python,str(script.resolve()),str((a.out/row['file']).resolve()),'-o',str(dest.resolve())],check=True,cwd=a.location_root.resolve())
            if not dest.is_file() or not dest.stat().st_size: raise RuntimeError('Missing reconstruction')
    print(f'{len(rows)} source frames; multi-view registration not implemented')
if __name__=='__main__': main()
