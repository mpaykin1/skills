#!/usr/bin/env python3
"""META canvas regression gate, adapted from Chong-U's MIT imgdiff.py.
Upstream: chongdashu/phaserjs-oakwoods b3ccb0c31cd35212c0211d06cf00c5831248efaa.
Changes: fail-closed region masks/bounds, raw and composited color metrics, opaque heatmap, JSON evidence.
"""
from __future__ import annotations
import argparse, json, math, hashlib
from pathlib import Path
from PIL import Image
import numpy as np

def threshold(x,name):
    if isinstance(x,bool) or not isinstance(x,(int,float)) or not math.isfinite(x) or not 0<=x<=255: raise ValueError(f'invalid {name}')
    return float(x)

def inspect_image_pair(baseline,current,config=None):
    cfg={} if config is None else config
    if not isinstance(cfg,dict) or set(cfg)-{'global','regions','backgrounds'}: raise ValueError('unknown or invalid config')
    a,b=[np.array(Image.open(p).convert('RGBA'),dtype=np.int16) for p in (baseline,current)]
    if a.shape!=b.shape: raise ValueError(f'size mismatch {a.shape} vs {b.shape}')
    h,w,_=a.shape
    bg=cfg.get('backgrounds',[[0,0,0],[255,255,255]])
    if not isinstance(bg,list) or not bg: raise ValueError('need at least one background')
    for rgb in bg:
        if not isinstance(rgb,list) or len(rgb)!=3 or any(type(v)!=int or not 0<=v<=255 for v in rgb): raise ValueError('invalid background')
    if len(set(map(tuple,bg)))!=len(bg): raise ValueError('duplicate background')
    def comp(x,c):return (x[:,:,:3].astype(np.int32)*x[:,:,3:4]+np.array(c,dtype=np.int32)*(255-x[:,:,3:4])+127)//255
    raw=np.abs(a-b); visible=np.maximum.reduce([np.abs(comp(a,c)-comp(b,c)) for c in bg]);
    # Explicit raw channel diff remains separate: transparent source data changes are visible to this audit, even if not visually exposed.
    delta=np.maximum(raw.max(axis=2),visible.max(axis=2)); heat=np.zeros((h,w,3),np.uint8);heat[:,:,0]=np.minimum(255,delta*10);heat[:,:,1]=np.minimum(255,delta*3)
    def scope(name,mask,limits):
        if not isinstance(limits,dict) or set(limits)-{'max_rms','max_channel','max_changed_pixels','mode'}: raise ValueError('invalid limit')
        mode=limits.get('mode','raw');D={'raw':raw,'visible':visible}.get(mode);
        if D is None: raise ValueError('invalid mode')
        rms_limit=threshold(limits.get('max_rms',0),'max_rms');max_limit=threshold(limits.get('max_channel',0),'max_channel');pixels=limits.get('max_changed_pixels',0)
        if type(pixels)!=int or pixels<0 or pixels>int(mask.sum()): raise ValueError('invalid changed pixel limit')
        if not mask.any(): raise ValueError('empty comparison region')
        d=D[mask];rms=float(np.sqrt(np.mean(d.astype(np.float64)**2)));m=int(d.max());n=int((d.max(axis=1)>0).sum());return {'name':name,'mode':mode,'pixels':int(mask.sum()),'changed_pixels':n,'rms':rms,'max_channel':m,'limits':{'max_rms':rms_limit,'max_channel':max_limit,'max_changed_pixels':pixels},'pass':rms<=rms_limit and m<=max_limit and n<=pixels}
    scopes=[scope('full_frame',np.ones((h,w),bool),cfg.get('global',{}))]; used={'full_frame'}
    regions=cfg.get('regions',[])
    if not isinstance(regions,list):raise ValueError('invalid regions')
    for x in regions:
        if not isinstance(x,dict) or set(x)-{'name','rect','mask','limits'} or not isinstance(x.get('name'),str) or not x['name'].strip() or x['name'] in used or (('rect' in x)==('mask' in x)):raise ValueError('invalid region descriptor')
        used.add(x['name']); m=np.zeros((h,w),bool)
        if 'rect' in x:
            r=x['rect'];
            if not isinstance(r,list) or len(r)!=4 or any(type(z)!=int for z in r):raise ValueError('invalid rectangle')
            x0,y0,x1,y1=r
            if not (0<=x0<x1<=w and 0<=y0<y1<=h): raise ValueError('rectangle outside image')
            m[y0:y1,x0:x1]=1
        else:
            with Image.open(x['mask']) as img:
                if img.size!=(w,h) or img.mode not in ('1','L'): raise ValueError('mask must be matching binary grayscale')
                vals=np.array(img.convert('L'))
            if not np.isin(vals,[0,255]).all():raise ValueError('non-binary mask')
            m=vals>0
        scopes.append(scope(x['name'],m,x.get('limits',{})))
    return {'status':'PASS' if all(x['pass'] for x in scopes) else 'FAIL','width':w,'height':h,'alpha_changes':int((raw[:,:,3]>0).sum()),'backgrounds':bg,'baseline_sha256':hashlib.sha256(Path(baseline).read_bytes()).hexdigest(),'current_sha256':hashlib.sha256(Path(current).read_bytes()).hexdigest(),'scopes':scopes},Image.fromarray(heat,'RGB')

def main():
    p=argparse.ArgumentParser();p.add_argument('baseline');p.add_argument('current');p.add_argument('--config');p.add_argument('--receipt',required=True);p.add_argument('--heatmap',required=True);a=p.parse_args()
    try:
        original=[Path(a.baseline).resolve(),Path(a.current).resolve()];output=[Path(a.receipt).resolve(),Path(a.heatmap).resolve()]
        if set(original)&set(output) or len(set(output))!=2:raise ValueError('output aliases source or each other')
        cfg=json.loads(Path(a.config).read_text()) if a.config else None
        if a.config: original.append(Path(a.config).resolve())
        if isinstance(cfg,dict) and isinstance(cfg.get('regions'),list):
            original.extend(Path(r['mask']).resolve() for r in cfg['regions'] if isinstance(r,dict) and isinstance(r.get('mask'),str))
        if set(original)&set(output):raise ValueError('output aliases config or mask')
        r,h=inspect_image_pair(original[0],original[1],cfg);h.save(output[1]);output[0].write_text(json.dumps(r,indent=2));return 0 if r['status']=='PASS' else 1
    except Exception as e:
        print(f'BLOCKED: {e}');return 2
if __name__=='__main__':raise SystemExit(main())
