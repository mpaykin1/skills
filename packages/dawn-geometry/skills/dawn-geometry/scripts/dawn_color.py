"""Build one canonical Dawn palette with the genuine pinned OCIO CPU processor.
No display grading of existing sprites, physical volume or PBR channels.
"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
VERSION='2.4.2'
CONFIG='cg-config-v2.2.0_aces-v1.3_ocio-v2.4'
SOURCE='sRGB - Texture'
DEST='Linear Rec.709 (sRGB)'
HEX={'gold':'FFD081','rose':'DB699B','violet':'7954C0','amber':'FF9B42','peach':'FFA28F','black':'000000'}

def decode(x):
    return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)

def encode(x):
    x=np.clip(x,0,1);return np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)

def validate(p):
    if p.get('schema')!='dawn-ocio-palette-v1' or p.get('ocio_version')!=VERSION or p.get('config')!=CONFIG or p.get('source')!=SOURCE or p.get('working')!=DEST or p.get('display_encoding')!='srgb' or not p.get('cache_id') or p.get('srgb_hex')!=HEX:
        raise ValueError('unexpected color profile')
    colors=p['linear_rgb']
    if set(colors)!=set(HEX):raise ValueError('palette keys')
    for k,h in HEX.items():
        v=np.asarray(colors[k],float);target=decode(np.array([int(h[i:i+2],16) for i in (0,2,4)])/255)
        if v.shape!=(3,) or not np.isfinite(v).all() or np.any(v<0) or np.any(v>1) or np.max(np.abs(v-target))>0.0002:raise ValueError('wrong working-space palette: '+k)
    if colors['black']!=[0,0,0]:raise ValueError('black must stay black')
    return p

def build():
    import PyOpenColorIO as ocio
    if ocio.__version__!=VERSION:raise RuntimeError('reviewed OCIO 2.4.2 required')
    cfg=ocio.Config.CreateFromBuiltinConfig(CONFIG);cfg.validate()
    if cfg.getColorSpace(SOURCE) is None or cfg.getColorSpace(DEST) is None:raise RuntimeError('required color spaces unavailable')
    cpu=cfg.getProcessor(SOURCE,DEST).getDefaultCPUProcessor()
    rgb=np.array([[int(h[i:i+2],16)/255 for i in (0,2,4)] for h in HEX.values()],dtype=np.float32)
    cpu.applyRGB(rgb)
    if np.max(np.abs(rgb[-1]))>1e-7:raise RuntimeError('black lifted')
    rgb[-1]=0
    p=dict(schema='dawn-ocio-palette-v1',ocio_version=VERSION,config=CONFIG,source=SOURCE,working=DEST,display_encoding='srgb',cache_id=str(cfg.getCacheID()),srgb_hex=HEX,linear_rgb={k:[float(x) for x in v] for k,v in zip(HEX,rgb)})
    return validate(p)

def load(path,expected):
    data=Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest()!=expected:raise ValueError('palette hash mismatch')
    return validate(json.loads(data))

def arc_srgb8(arc,p):
    # The same smoothstep interpolation in scene-linear RGB as the GLSL edge shader.
    def sm(lo,hi):
        t=np.clip((arc-lo)/(hi-lo),0,1)[...,None];return t*t*(3-2*t)
    c=p['linear_rgb'];a=np.asarray(c['gold']);b=np.asarray(c['rose']);v=np.asarray(c['violet'])
    m=a+(b-a)*sm(0,.64);m=m+(v-m)*sm(.55,1)
    return np.rint(255*encode(m))

if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('output',type=Path);args=a.parse_args();p=build()
    data=(json.dumps(p,sort_keys=True,separators=(',',':'))+'\n').encode()
    with args.output.open('xb') as f:f.write(data)
    print(hashlib.sha256(data).hexdigest())
