"""Actual Mantaflow cache -> reviewed NanoVDB crop -> OpenVKL CPU -> OCIO recipe.
No synthetic input or native fallback; existing runtime volume remains untouched.
"""
import argparse, hashlib, json, math, re, shutil, subprocess, tempfile
from pathlib import Path
import numpy as np

def check(ok,msg):
    if not ok: raise ValueError(msg)
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1048576),b''):h.update(b)
    return h.hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf8'))
def write(p,v):p.write_text(json.dumps(v,indent=2),encoding='utf8')
def local(root,p):
    p=(root/p).resolve();check(p.is_relative_to(root.resolve()) and p.is_file(),'source path');return p
def binary(p,digest):
    p=p.resolve();check(p.is_file() and sha(p)==digest,'reviewed binary hash');return p

def inputs(recipe,pack):
    c=read(recipe);m=read(pack/'volume.json');frames=c['frames'];shape=c['shape'];origin=c['origin'];stride=c.get('stride',1)
    check(c['source']=='blender-mantaflow' and c['fps']==24 and 16<=len(frames)<=64,'actual cache recipe')
    check(len(shape)==len(origin)==3 and all(type(x) is int and 8<=x<=96 for x in shape) and all(type(x) is int and abs(x)<=1000000 for x in origin),'crop')
    check(type(stride) is int and 1<=stride<=4 and all(x%stride==0 for x in shape),'stride')
    dims=[x//stride for x in shape];sz=[dims[0],dims[2],dims[1]];check(all(2<=x<=64 for x in sz) and math.prod(sz)*4*len(frames)<=33554432,'volume budget')
    check(m['schema']=='openvdb-fire-v1' and m['source']=='blender-mantaflow-openvdb' and m.get('native_extraction')=='nanovdb-float-verified-crop' and m['fps']==24 and m['frames']==len(frames) and m['size']==sz,'use matching NanoVDB pack')
    check([e['sha256'] for e in frames]==m['source_frame_sha256'] and len(set(m['source_frame_sha256']))>1,'frame provenance')
    check(all(b['frame']==a['frame']+1 for a,b in zip(frames,frames[1:])),'timeline')
    raw=pack/'volume.rgba';check(raw.stat().st_size==math.prod(sz)*4*len(frames) and sha(raw)==m['sha256'],'existing volume hash')
    step=float(m['world_size_m'][0])/sz[0];check(math.isfinite(step) and 0<step<=2 and np.allclose(m['world_size_m'],np.asarray(sz)*step,rtol=1e-6,atol=1e-8),'world dimensions')
    ext=float(c.get('extinction',2));em=float(c.get('emission',5));check(0<ext<=20 and 0<em<=30,'shading bounds')
    names=[c['density_grid'],c['flame_grid']];check(all(isinstance(n,str) and 0<len(n)<=128 for n in names) and names[0]!=names[1],'grid names')
    paths=[local(recipe.parent,e['file']) for e in frames];check(len(set(paths))==len(paths) and all(p.suffix.lower()=='.vdb' and p.stat().st_size<=268435456 and sha(p)==e['sha256'] for p,e in zip(paths,frames)),'cache bytes')
    return c,m,paths,shape,origin,stride,sz,step,ext,em,names

def check_frame(a,h,w):
    check(a.dtype==np.float32 and a.shape==(h,w,4) and np.isfinite(a).all(),'frame shape/finite')
    check(a.min()>=0 and a[...,:3].max()<=65504 and a[...,3].max()<=1 and a[...,3].max()>.01 and not np.any((a[...,3:4]==0)&(a[...,:3]!=0)),'frame ranges/alpha')
def compare_motion(prev,a):
    return float(np.mean(np.abs(prev[...,:3]*prev[...,3:4]-a[...,:3]*a[...,3:4]))+np.mean(np.abs(prev[...,3]-a[...,3])))
def render(recipe,pack,out,extractor,renderer,extractor_hash,renderer_hash,scale,asset):
    c,m,paths,shape,origin,stride,sz,step,ext,em,names=inputs(recipe,pack);check(1<=scale<=4 and re.fullmatch(r'[A-Za-z0-9_-]{1,64}',asset),'scale/asset')
    extractor=binary(extractor,extractor_hash);renderer=binary(renderer,renderer_hash);check(not out.exists(),'output exists');out.parent.mkdir(parents=True,exist_ok=True)
    # Verify the source transform again against the existing pack.
    import openvdb as vdb
    nx,ny,nz=sz;dims=[nx,nz,ny];h,w=ny*scale,nx*scale;tmp=Path(tempfile.mkdtemp(prefix='.vkl-',dir=out.parent));entries=[]
    try:
        for i,p in enumerate(paths):
            fields=[]
            with tempfile.TemporaryDirectory(prefix='vkl-fields-') as td:
                td=Path(td)
                for j,name in enumerate(names):
                    g=vdb.read(str(p),name);t=g.transform;pos=np.array(t.indexToWorld(tuple(origin)));basis=np.stack([np.asarray(t.indexToWorld(tuple(int(x) for x in np.array(origin)+np.eye(3,dtype=int)[k])))-pos for k in range(3)],axis=1)
                    check(t.isLinear and np.allclose(pos,m['source_origin_blender_m'],atol=1e-6) and np.allclose(basis,np.eye(3)*step/stride,rtol=1e-5,atol=1e-8),'source transform mismatch')
                    b=td/f'{j}.f32';nv=td/f'{j}.nvdb';subprocess.run([str(extractor),str(p),name,str(nv),str(b),*map(str,origin),*map(str,shape)],check=True,timeout=90)
                    check(b.stat().st_size==math.prod(shape)*4,'crop length');a=np.fromfile(b,dtype='<f4').reshape(shape);check(np.isfinite(a).all() and a.min()>=-1e-5 and a.max()<=10000,'field range');a=np.maximum(a,0)
                    a=a.reshape(dims[0],stride,dims[1],stride,dims[2],stride).mean((1,3,5));fields.append(np.ascontiguousarray(a.transpose(1,2,0)[::-1],dtype='<f4'))
                check(fields[1].max()>.001,'empty flame')
                # Reconstruct the existing NanoVDB pack's art-directed transfer function.
                d,f=fields;heat=1-np.exp(-f*em);smoke=np.array([.16,.14,.13],np.float32);hot=np.stack([np.ones_like(heat),.20+.7*heat,.025+.37*heat],-1);rgb=smoke*(1-heat[...,None])+hot*heat[...,None];alpha=1-np.exp(-(d*ext+f*em)*step)
                expected=np.uint8(np.clip(np.concatenate([rgb,alpha[...,None]],-1),0,1)*255+.5)
                with (pack/'volume.rgba').open('rb') as src:
                    src.seek(i*math.prod(sz)*4);packed=np.frombuffer(src.read(math.prod(sz)*4),np.uint8).reshape(nz,ny,nx,4)
                check(np.max(np.abs(packed.astype(np.int16)-expected.astype(np.int16)))<=1,'physical crop does not match existing volume frame')
                b=td/'fields.f32';b.write_bytes(b''.join(a.tobytes() for a in fields));o=td/'out.f32';subprocess.run([str(renderer),str(b),str(o),*map(str,sz),str(step),str(scale),str(ext),str(em)],check=True,timeout=120)
                check(o.stat().st_size==w*h*16,'output length');a=np.fromfile(o,dtype='<f4').reshape(h,w,4);check_frame(a,h,w)
            p=tmp/f'{i:04}.npy';np.save(p,a,allow_pickle=False);entries.append({'frame':i,'file':p.name,'sha256':sha(p)})
        r={'schema':'meta-ocio-render-v1','source_kind':'unapproved-linear-render','asset_id':asset,'source_recipe_sha256':sha(recipe),'source_space':'Linear Rec.709 (sRGB)','display':'sRGB - Display','view':'ACES 1.0 - SDR Video','alpha':'straight','fps':24,'frames':entries};write(tmp/'ocio-recipe.json',r)
        write(tmp/'preview.json',{'schema':'meta-openvkl-preview-v1','backend':'openvkl-cpu','upstream':'8c6ba526813b871a624cb9d73d4cbb689ac7f4ce','source_pack_sha256':sha(pack/'volume.json'),'source_manifest_sha256':sha(recipe),'source_frame_sha256':m['source_frame_sha256'],'source_frame_start':c['frames'][0]['frame'],'renderer_sha256':renderer_hash,'extractor_sha256':extractor_hash,'ocio_recipe_sha256':sha(tmp/'ocio-recipe.json'),'view':'+Z','scale':scale,'size':[w,h],'approved':False});audit(recipe,pack,tmp);check(not out.exists(),'output exists');tmp.rename(out)
    finally:
        if tmp.exists():shutil.rmtree(tmp)
def audit(recipe,pack,out):
    c,m,_,_,_,_,sz,*_=inputs(recipe,pack);p=read(out/'preview.json');r=read(out/'ocio-recipe.json');check(p['schema']=='meta-openvkl-preview-v1' and p['backend']=='openvkl-cpu' and p['source_pack_sha256']==sha(pack/'volume.json') and p['source_manifest_sha256']==sha(recipe) and p['source_frame_sha256']==m['source_frame_sha256'] and p['source_frame_start']==c['frames'][0]['frame'] and p['ocio_recipe_sha256']==sha(out/'ocio-recipe.json'),'provenance')
    check(r['schema']=='meta-ocio-render-v1' and r['source_recipe_sha256']==sha(recipe) and r['source_space']=='Linear Rec.709 (sRGB)' and r['alpha']=='straight' and r['fps']==24 and len(r['frames'])==m['frames'],'recipe');scale=p['scale'];check(type(scale) is int and 1<=scale<=4 and p['view']=='+Z','view');w,h=p['size'];check([w,h]==[sz[0]*scale,sz[1]*scale],'size')
    first=prev=None;motion=[]
    for i,e in enumerate(r['frames']):
        name=f'{i:04}.npy';f=out/name;check(e['frame']==i and e['file']==name and f.stat().st_size<=w*h*16+4096 and sha(f)==e['sha256'],'frame hash');a=np.load(f,allow_pickle=False);check_frame(a,h,w)
        if first is None:first=a
        if prev is not None:motion.append(compare_motion(prev,a))
        prev=a
    med=float(np.median(motion));check(med>1e-5 and np.mean(np.array(motion)>5e-6)>=.8,'static/repeated projection');check(compare_motion(first,prev)<=max(.01,4*med),'loop seam')
    return p
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('mode',choices=['render','audit']);ap.add_argument('recipe',type=Path);ap.add_argument('pack',type=Path);ap.add_argument('out',type=Path);ap.add_argument('--extractor',type=Path);ap.add_argument('--renderer',type=Path);ap.add_argument('--extractor-sha256');ap.add_argument('--renderer-sha256');ap.add_argument('--scale',type=int,default=2);ap.add_argument('--asset',default='fire-preview');a=ap.parse_args()
    if a.mode=='audit':audit(a.recipe,a.pack,a.out)
    else:render(a.recipe,a.pack,a.out,a.extractor,a.renderer,a.extractor_sha256,a.renderer_sha256,a.scale,a.asset)
