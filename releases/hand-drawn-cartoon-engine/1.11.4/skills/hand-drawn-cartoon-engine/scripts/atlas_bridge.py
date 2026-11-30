"""Offline native MaxRects layout + pixel-exact PNG sheets. Original clip untouched."""
import argparse, copy, hashlib, json, math, re, subprocess, tempfile
from pathlib import Path
from PIL import Image

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def sources(clip_path):
    p=Path(clip_path).resolve(); m=json.loads(p.read_text('utf8'))
    if m.get('schema')!=1 or m.get('approved') is not True or not m.get('actorId') or not m.get('clipId'):
        raise ValueError('Approved canonical clip required')
    w,h=m['width'],m['height']; frames=m['frames']
    if type(w)!=int or type(h)!=int or min(w,h)<1 or max(w,h)>4096 or w*h>4194304 or not 1<=len(frames)<=10000:
        raise ValueError('Invalid canvas or timeline')
    if type(m.get('loop'))!=bool: raise ValueError('Invalid loop')
    ids={}; mapping={}; last=None; labels=None
    for f in frames:
        n=f['number']; name=f['file']; duration=f['duration']; px=f['pivotX']; py=f['pivotY']; angles=f['angles']
        if type(n)!=int or n<1 or (last is not None and n!=last+1) or not re.fullmatch(r'cel\.\d+\.png',name): raise ValueError('Invalid frame')
        last=n
        if not all(type(x) in (int,float) and math.isfinite(x) for x in [duration,px,py]) or duration<=0 or not(0<=px<=w and 0<=py<=h): raise ValueError('Invalid timing/pivot')
        if not isinstance(angles,dict) or not angles or not all(isinstance(k,str) and k and type(v) in (int,float) and math.isfinite(v) for k,v in angles.items()): raise ValueError('Invalid joint labels')
        if labels is None: labels=set(angles)
        if labels!=set(angles): raise ValueError('Joint labels changed')
        src=p.parent/name
        if src.is_symlink() or not src.is_file() or sha(src)!=f['sha256']: raise ValueError('Frame hash mismatch')
        with Image.open(src) as im:
            if im.format!='PNG' or im.mode!='RGBA' or im.size!=(w,h): raise ValueError('RGBA PNG size mismatch')
            im.load(); lo,hi=im.getchannel('A').getextrema()
            if lo!=0 or hi==0: raise ValueError('Missing transparent background or empty frame')
            key=hashlib.sha256(im.tobytes()).hexdigest()
        ids.setdefault(key,src);mapping[n]=key
    return m,ids,mapping

def materialize(m,ids,mapping,layout,dest,gutter,max_size):
    if layout.get('packer')!='maxrects-packer@3.0.0': raise ValueError('Expected native layout contract')
    dest=Path(dest);w,h=m['width'],m['height'];placed={};pages=[]
    # Each padded rectangle includes an extruded edge, no rotation, no alpha blending.
    for i,page in enumerate(layout['sheets']):
        pw,ph=page['width'],page['height']
        if not all(type(v)==int and 0<v<=max_size for v in (pw,ph)): raise ValueError('Invalid page size')
        canvas=Image.new('RGBA',(pw,ph));used=[];name=f'atlas.{i:03}.png'
        for r in page['rects']:
            k=r['id'];x,y,rw,rh=[r[z] for z in ('x','y','w','h')]
            if k not in ids or k in placed or any(type(v)!=int for v in (x,y,rw,rh)) or (rw,rh)!=(w+2*gutter,h+2*gutter) or min(x,y)<0 or x+rw>pw or y+rh>ph: raise ValueError('Invalid placement')
            if any(x<a+c and a<x+rw and y<b+d and b<y+rh for a,b,c,d in used): raise ValueError('Overlap')
            used.append((x,y,rw,rh)); xx,yy=x+gutter,y+gutter
            with Image.open(ids[k]) as im:
                im.load();canvas.paste(im,(xx,yy))
                for dx,dy,sx,sy,sw,sh in [(x,yy,0,0,1,h),(xx+w,yy,w-1,0,1,h),(xx,y,0,0,w,1),(xx,yy+h,0,h-1,w,1),(x,y,0,0,1,1),(xx+w,y,w-1,0,1,1),(x,yy+h,0,h-1,1,1),(xx+w,yy+h,w-1,h-1,1,1)]:
                    # Explicit axis-dependent extrusion, including one-pixel source dimensions.
                    tw=w if dx==xx else gutter; th=h if dy==yy else gutter
                    canvas.paste(im.crop((sx,sy,sx+sw,sy+sh)).resize((tw,th),Image.Resampling.NEAREST),(dx,dy))
            placed[k]={'page':i,'x':xx,'y':yy,'w':w,'h':h,'rgbaSha256':k}
        if not used: raise ValueError('Empty page')
        out=dest/name;canvas.save(out,compress_level=9)
        with Image.open(out) as check:
            check.load()
            for k,r in placed.items():
                if r['page']==i and hashlib.sha256(check.crop((r['x'],r['y'],r['x']+w,r['y']+h)).tobytes()).hexdigest()!=k: raise ValueError('Pixel parity failed')
        pages.append({'file':name,'width':pw,'height':ph,'sha256':sha(out)})
    if set(placed)!=set(ids): raise ValueError('Missing placements')
    result={'schema':1,'packer':layout['packer'],'gutter':gutter,'pages':pages,'clip':copy.deepcopy(m)}
    for f in result['clip']['frames']: f['atlas']=placed[mapping[f['number']]].copy()
    (dest/'atlas.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')
    return result

def build(clip_path,dest,max_size=2048,gutter=2):
    if type(max_size)!=int or not 64<=max_size<=4096 or type(gutter)!=int or not 2<=gutter<=8: raise ValueError('Invalid atlas options')
    dest=Path(dest).resolve()
    if dest.exists(): raise ValueError('Output already exists')
    m,ids,mapping=sources(clip_path); w,h=m['width'],m['height']
    data={'width':max_size,'height':max_size,'items':[{'id':k,'width':w+2*gutter,'height':h+2*gutter} for k in ids]}
    try:
        proc=subprocess.run(['node',str(Path(__file__).with_name('maxrects_layout.mjs'))],input=json.dumps(data),text=True,capture_output=True,check=True,timeout=120)
    except (OSError,subprocess.SubprocessError) as e:
        raise RuntimeError('Native MaxRects layout unavailable/failed: '+str(getattr(e,'stderr',None) or e)) from e
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as td:
        target=Path(td)/'atlas';target.mkdir()
        result=materialize(m,ids,mapping,json.loads(proc.stdout),target,gutter,max_size)
        target.rename(dest)
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('clip');p.add_argument('output');p.add_argument('--max-size',type=int,default=2048);p.add_argument('--gutter',type=int,default=2);a=p.parse_args();build(a.clip,a.output,a.max_size,a.gutter)
