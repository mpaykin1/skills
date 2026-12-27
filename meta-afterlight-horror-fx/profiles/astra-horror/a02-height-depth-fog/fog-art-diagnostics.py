import json,pathlib,hashlib,numpy as np
from PIL import Image
p=pathlib.Path('.')
files={'reference':'../drowned-city-reference-round5/private/IMG_7683(2).jpeg','baseline':'../drowned-city-reference-round8/compact-hero.png','candidate':'compact-hero.png','trialV1':'../a02-height-depth-fog-selected/preview-fog-1.png','trialV2':'../a02-height-depth-fog-v2/compact-hero.png'}
regions={'foregroundStone':[0,.03,.17,.28],'leftMouth':[.35,.30,.47,.55],'lowerCityMouth':[.46,.41,.62,.59],'upperCity':[.49,.20,.88,.41],'nearClock':[.04,.45,.24,.80],'rightTram':[.62,.37,.91,.61]}
out={}
for role,n in files.items():
 f=p/n
 if not f.exists():continue
 im=np.asarray(Image.open(f).convert('RGB'),dtype=float)/255;H,W=im.shape[:2];lum=np.sum(im*np.array([.2126,.7152,.0722]),axis=2);r={}
 for k,(x0,y0,x1,y1) in regions.items():
  a=lum[int(H*y0):int(H*y1),int(W*x0):int(W*x1)];r[k]={'mean':float(a.mean()),'std':float(a.std()),'darkShare':float((a<.16).mean())}
 out[role]={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'regions':r,'scope':'Descriptive normalized screen regions; differing composition, not art similarity or calibrated physical luminance.'}
(p/'fog-art-diagnostics.json').write_text(json.dumps(out,indent=2))
