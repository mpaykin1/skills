"""Offline OpenToonz full-cel bridge; never generates or changes approved drawings."""
import argparse, hashlib, json, math, re, shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image

def positive(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and math.isfinite(n) and n > 0

def finite(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and math.isfinite(n)

def pack(folder, meta, dest):
    folder, dest = Path(folder).resolve(), Path(dest).resolve()
    if dest.exists(): raise ValueError('Output must not already exist')
    if meta.get('approved') is not True or not meta.get('actorId') or not meta.get('clipId'):
        raise ValueError('Explicit author approval, actorId and clipId required')
    fps=meta['fps']; frames=meta['frames']; loop=meta.get('loop',True)
    if not positive(fps) or not isinstance(loop,bool) or not frames: raise ValueError('Invalid timeline')
    if not isinstance(meta.get('source'),str) or not meta['source'].strip(): raise ValueError('Missing author source')
    pngs={}
    for p in folder.glob('*.png'):
        m=re.fullmatch(r'cel\.(\d+)\.png',p.name)
        if m:
            n=int(m[1]);
            if n in pngs or p.is_symlink(): raise ValueError('Ambiguous frame or symlink')
            pngs[n]=p
    numbers=[f['number'] for f in frames]
    if any(type(n) is not int or n<1 for n in numbers) or numbers!=sorted(set(numbers)) or set(numbers)!=set(pngs):
        raise ValueError('Frame numbers must be sorted, unique and exactly match rendered files')
    if any(b!=a+1 for a,b in zip(numbers,numbers[1:])): raise ValueError('Missing exposure; export every frame')
    result=[]; size=None; labels=None; hashes=set()
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        target=Path(tmp)/'clip';target.mkdir()
        for f in frames:
            n=f['number']; p=pngs[n]; angles=f['angles']; pivot=f['pivot']; duration=f.get('duration',1/fps)
            if not isinstance(angles,dict) or not angles or not all(isinstance(k,str) and k and finite(v) for k,v in angles.items()): raise ValueError('Invalid joint labels')
            if labels is None: labels=set(angles)
            if set(angles)!=labels: raise ValueError('Inconsistent joint labels')
            if not positive(duration) or not isinstance(pivot,list) or len(pivot)!=2 or not all(finite(v) for v in pivot): raise ValueError('Invalid pivot/timing')
            with Image.open(p) as im:
                if im.format!='PNG' or im.mode!='RGBA': raise ValueError('Expected original RGBA PNG')
                im.load(); alpha=im.getchannel('A'); low,high=alpha.getextrema()
                if low!=0 or high==0: raise ValueError('Missing transparent background or empty frame')
                if size is None: size=im.size
                if im.size!=size or not (0<=pivot[0]<=size[0] and 0<=pivot[1]<=size[1]): raise ValueError('Inconsistent canvas or invalid pivot')
                hashes.add(hashlib.sha256(im.tobytes()).hexdigest())
            name=f'cel.{n:06}.png'; shutil.copyfile(p,target/name)
            result.append(dict(file=name,number=n,duration=duration,pivotX=pivot[0],pivotY=pivot[1],angles=angles,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
        manifest=dict(schema=1,approved=True,actorId=meta['actorId'],clipId=meta['clipId'],source=meta['source'],fps=fps,loop=loop,width=size[0],height=size[1],uniquePixelFrames=len(hashes),frames=result)
        (target/'clip.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
        target.rename(dest)
    return manifest

def render(scene, exe, meta, dest):
    binary=shutil.which(exe)
    if not binary: raise RuntimeError('BLOCKED_RUNTIME: tcomposer not installed')
    scene=Path(scene).resolve()
    if scene.suffix.lower()!='.tnz' or not scene.is_file(): raise ValueError('Saved .tnz scene required')
    nums=[f['number'] for f in meta['frames']]
    if not nums or any(type(n) is not int or n<1 for n in nums) or nums!=list(range(nums[0],nums[-1]+1)): raise ValueError('Contiguous positive frame range required')
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([binary,str(scene),'-o',str(Path(tmp)/'cel..png'),'-range',str(nums[0]),str(nums[-1]),'-step','1','-shrink','1'],check=True,timeout=600)
        return pack(tmp,meta,dest)

def main():
    p=argparse.ArgumentParser(); p.add_argument('mode',choices=['pack','render']);p.add_argument('input');p.add_argument('metadata');p.add_argument('output');p.add_argument('--tcomposer',default='tcomposer');a=p.parse_args()
    m=json.loads(Path(a.metadata).read_text(encoding='utf8'))
    if a.mode=='pack': pack(a.input,m,a.output)
    else: render(a.input,a.tcomposer,m,a.output)
if __name__=='__main__': main()
