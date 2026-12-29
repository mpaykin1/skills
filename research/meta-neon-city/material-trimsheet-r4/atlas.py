from PIL import Image,ImageFilter
import numpy as np,json,hashlib,base64
from pathlib import Path
P=Path(__file__).resolve().parent
# Actual Material Maker trim node cumulative band selection, adapted to raster inputs;
# Material Maker MIT notice in source/. New original textures, no third-party artwork.
mm=json.loads((P/'source/trimsheet.mmg').read_text());assert any('+= $size#' in s for s in mm['shader_model']['code'])
rng=np.random.default_rng(60041);W,H=128,64
def noise(w,h):
 a=Image.fromarray(np.uint8(rng.random((h,w))*255));return np.asarray(a.resize((W,H),Image.Resampling.BILINEAR),dtype=np.float32)/255
low=noise(6,5);fine=noise(42,26);micro=noise(100,54);streak=noise(28,3);soft=noise(12,9)
def rgb(lo,hi,weight,rough):
 t=np.clip(weight,0,1)[...,None];rgb=np.asarray(lo)*(1-t)+np.asarray(hi)*t
 return np.concatenate([np.uint8(np.clip(rgb,0,255)),np.uint8(np.clip(rough,0,1)[...,None]*255)],axis=2)
rust=np.clip(.45*low+.26*streak+.18*fine+.11*micro,0,1)
moss=np.clip(.5*low+.22*soft+.20*fine+.08*micro,0,1)
soot=np.clip(.45*streak+.36*low+.19*micro,0,1)
concrete=np.clip(.43*soft+.31*fine+.26*micro,0,1)
bands=[rgb([31,17,9],[134,62,26],rust,.77+.16*fine),rgb([22,33,17],[92,117,51],moss,.82+.14*fine),rgb([17,19,23],[71,55,47],soot,.69+.14*micro),rgb([65,72,73],[163,154,132],concrete,.74+.15*fine)]
# Cumulative band selector used by upstream node; exact boundary checks for 4 equal bands.
sizes=[.25]*4
def select(u):
 acc=0
 for i,s in enumerate(sizes):
  acc+=s
  if acc>u:return i
 return -1
assert [select(v) for v in [0,.24999,.25,.49999,.5,.75,.99999,1.0]]==[0,0,1,1,2,3,3,-1]
# Each band has 2 replicated border rows, no unrelated atlas bleed.
atlas=np.concatenate([np.concatenate([b[:1].repeat(2,axis=0),b[2:-2],b[-1:].repeat(2,axis=0)]) for b in bands],axis=0)
assert atlas.shape==(256,128,4)
Image.fromarray(atlas,'RGBA').save(P/'trim-atlas.png');raw=atlas.tobytes()
(P/'atlas.json').write_text(json.dumps({'width':W,'height':256,'bandRows':H,'bands':['rust','moss','soot','concrete'],'rawSHA':hashlib.sha256(raw).hexdigest(),'rgba64':base64.b64encode(raw).decode()}))
print(len(raw),hashlib.sha256(raw).hexdigest())
