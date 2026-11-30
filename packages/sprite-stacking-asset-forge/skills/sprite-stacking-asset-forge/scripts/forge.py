#!/usr/bin/env python3
"""CPU packer for authored RGBA volumes; not a text-to-3D generator."""
import argparse, json, math, shutil, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from jsonschema import validate

SCHEMA=Path(__file__).resolve().parents[1]/'references/asset-manifest.schema.json'
def read(p): return json.loads(Path(p).read_text(encoding='utf8'))
def write(p,obj): Path(p).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf8')
def safe_id(s):
    if not s or any(c not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_.-' for c in s) or s in ('.','..'): raise ValueError(f'unsafe id {s}')
    return s
def load_manifest(p):
    m=read(p); validate(m,read(SCHEMA)); ids=[a['id'] for a in m['assets']]
    if len(set(ids))!=len(ids): raise ValueError('duplicate asset id')
    for a in m['assets']:
        safe_id(a['id']); clips=[c['clip_id'] for c in a['clips']]
        if len(set(clips))!=len(clips): raise ValueError('duplicate clip id')
        for c in clips: safe_id(c)
    return m
def confined(root,p):
    f=(root/p).resolve()
    if not f.is_relative_to(root.resolve()) or not f.is_file(): raise ValueError(f'invalid source {p}')
    return f
def load_volume(root,p,shape=None):
    v=np.load(confined(root,p),allow_pickle=False)
    if v.ndim!=4 or v.shape[-1]!=4 or v.dtype!=np.uint8 or not all(v.shape) or (shape and v.shape!=shape): raise ValueError('expected consistent uint8 Z,Y,X,4')
    if not np.any(v[...,3]>=128): raise ValueError('empty opaque pose')
    if np.any((v[...,3]>0)&(v[...,3]<128)): raise ValueError('translucent volume requires separate alpha-composited renderer')
    return v

def render(v,spacing,pivot,yaw,pitch,size=256):
    # Orthographic voxel-center projection with a depth buffer. Approximate preview;
    # use dedicated volume renderer for final subvoxel coverage/translucency.
    z,y,x=np.nonzero(v[...,3]>=128); shape=np.array(v.shape[:3][::-1]); s=np.array(spacing)
    xyz=(np.column_stack([x, v.shape[1]-1-y,z])+.5-shape/2)*s-np.array(pivot)
    a,b=np.radians([yaw,pitch]); right=np.array([np.cos(a),np.sin(a),0]); eye=np.array([np.sin(a)*np.cos(b),-np.cos(a)*np.cos(b),np.sin(b)]); up=np.cross(eye,right)
    scale=(size-8)/max(1e-9, np.linalg.norm(shape*s)+2*np.linalg.norm(pivot)); px=np.rint(xyz@right*scale+size/2).astype(int); py=np.rint(-xyz@up*scale+size/2).astype(int); depth=xyz@eye
    rgba=v[z,y,x].copy(); rgba[:,3]=255
    order=np.argsort(depth,kind='stable'); px,py,depth,rgba=px[order],py[order],depth[order],rgba[order]
    # splat each occupied voxel, resolving nearest depth even across overlapping splats
    rad=max(0,min(6,math.ceil(max(s)*scale/2)))
    out=np.zeros((size*size,4),np.uint8); zb=np.full(size*size,-np.inf)
    for dy in range(-rad,rad+1):
        for dx in range(-rad,rad+1):
            xx,yy=px+dx,py+dy; ok=(xx>=0)&(xx<size)&(yy>=0)&(yy<size); ix=(yy[ok]*size+xx[ok]); dd=depth[ok]; cc=rgba[ok]
            # sorted ascending depth; retain last (nearest) per pixel
            _,rev=np.unique(ix[::-1],return_index=True); j=len(ix)-1-rev; ix=ix[j]; dd=dd[j]; cc=cc[j]; mask=dd>=zb[ix]; zb[ix[mask]]=dd[mask]; out[ix[mask]]=cc[mask]
    return Image.fromarray(out.reshape(size,size,4),'RGBA')
def anim(path,images,fps,loop):
    if len(images)==1: images[0].save(path); return
    # finite APNG clips play once; infinite loops play forever. Rounded cumulative times.
    durations=[round((i+1)*1000/fps)-round(i*1000/fps) for i in range(len(images))]
    if min(durations)<1: raise ValueError('FPS too high')
    images[0].save(path,save_all=True,append_images=images[1:],duration=durations,loop=0 if loop else 1,disposal=1,blend=0)
def pack(args):
    m=load_manifest(args.manifest); a=next(a for a in m['assets'] if a['id']==args.asset); root=Path(args.input).resolve(); target=Path(args.output).resolve()
    if a['render_method']!='rgba_stack': raise ValueError('packer only supports opaque rgba_stack; route other methods separately')
    if target.exists(): raise ValueError('output already exists')
    g=read(root/'geometry.json'); spacing=np.asarray(g['spacing'],float); pivot=np.asarray(g['pivot'],float)
    if spacing.shape!=(3,) or pivot.shape!=(3,) or not np.isfinite(spacing).all() or not np.isfinite(pivot).all() or (spacing<=0).any(): raise ValueError('bad coordinates')
    if not isinstance(g.get('source'),str) or not g['source'].strip(): raise ValueError('missing source provenance')
    if a['slice_step_world'] is not None and not np.isclose(spacing[2],a['slice_step_world']): raise ValueError('slice spacing mismatch')
    clips=a['clips']; provided=g.get('clips',{})
    if set(provided)!=set(c['clip_id'] for c in clips): raise ValueError('incomplete or unexpected clips')
    if not clips and not a['static_reason']: raise ValueError('static asset requires reason')
    shape=None; first=None; results=[]; target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        out=Path(tmp)/'asset'; out.mkdir(); prev=out/'previews'; prev.mkdir()
        work=[(c,provided[c['clip_id']]['frames']) for c in clips] if clips else [(dict(clip_id='static',frame_count=1,fps=1,playback='hold',events=[],phases=[],duration_s=1),[g['static_frame']])]
        for c,files in work:
            n=c['frame_count']; fps=c['fps']; cid=c['clip_id']; loop=c['playback']=='loop'
            if not n or not fps or not math.isfinite(fps) or fps<=0 or len(files)!=n: raise ValueError(f'bad clip length {cid}')
            if c.get('duration_s') is None or not math.isclose(c['duration_s'],n/fps,abs_tol=.002): raise ValueError(f'bad duration {cid}')
            for ev in c['events']:
                if not 0<=ev['frame']<n: raise ValueError('event outside clip')
            for ph in c['phases']:
                if not 0<=ph['start_frame']<=ph['end_frame']<n: raise ValueError('phase outside clip')
            yaw_list=list(range(0,360,45)); pitch=float(g.get('preview_pitch',20)); views=[(y,pitch) for y in yaw_list]+[(0,90),(0,-90)]
            frames=[]; previews={v:[] for v in views}
            for i,f in enumerate(files):
                v=load_volume(root,f,shape); shape=v.shape
                if a['slice_count'] is not None and shape[0]!=a['slice_count']: raise ValueError('slice count mismatch')
                if a['resolution_px'] is not None and list(shape[2:0:-1])!=a['resolution_px']: raise ValueError('resolution mismatch')
                if first is None: first=v.copy()
                d=out/'poses'/cid/f'{i:04d}'; d.mkdir(parents=True); layers=[]
                for j,layer in enumerate(v):
                    p=f'{j:04d}.png'; Image.fromarray(layer,'RGBA').save(d/p); layers.append(p)
                write(d/'stack.json',dict(layers=layers,spacing=spacing.tolist(),pivot=pivot.tolist(),size=256)); frames.append(str((d/'stack.json').relative_to(out)))
                for angle in views: previews[angle].append(render(v,spacing,pivot,*angle))
            for (yaw,pitch),images in previews.items(): anim(prev/f'{cid}_yaw{yaw}_pitch{pitch:g}.png',images,fps,loop)
            results.append(dict(spec=c,frames=frames))
        anim(prev/'orbit360.png',[render(first,spacing,pivot,y,20) for y in range(0,360,10)],18,True)
        write(out/'clips.json',dict(asset=a,source=g['source'],axes='+X right,+Y forward,+Z up',spacing=spacing.tolist(),pivot=pivot.tolist(),clips=results,preview_renderer='approximate opaque CPU z-buffer',status='packed_pending_visual_review'))
        shutil.move(str(out),str(target))
    print(target)
def queue(args):
    m=load_manifest(args.manifest); done=set(read(args.completed)) if args.completed else set(); items=sorted(m['assets'],key=lambda a:a['priority'])
    print(json.dumps([dict(id=a['id'],priority=a['priority'],render_method=a['render_method'],clips=len(a['clips'])) for a in items if a['id'] not in done],ensure_ascii=False,indent=2))
def main():
    p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest='command',required=True); q=sub.add_parser('queue'); q.add_argument('manifest'); q.add_argument('--completed'); q.set_defaults(fn=queue); q=sub.add_parser('pack'); q.add_argument('manifest'); q.add_argument('asset'); q.add_argument('input'); q.add_argument('output'); q.set_defaults(fn=pack); a=p.parse_args(); a.fn(a)
if __name__=='__main__': main()
