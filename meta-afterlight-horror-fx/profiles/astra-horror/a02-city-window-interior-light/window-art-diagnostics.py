import json,pathlib,hashlib,numpy as np
from PIL import Image
p=pathlib.Path('.');files={'baseR8':'../drowned-city-reference-round8/compact-hero.png','trialV1':'../a02-city-window-interior-light/preview-hero.png','candidateV2':'preview-hero.png','ownerReference':'../drowned-city-reference-round5/private/IMG_7683(2).jpeg'}
out={}
for k,n in files.items():
 f=p/n;a=np.array(Image.open(f).convert('RGB')).astype(float)/255;H,W=a.shape[:2];a=a[int(.20*H):int(.50*H),int(.45*W):int(.90*W)];r,g,b=a.transpose(2,0,1);m=(r>g*1.25)&(g>b*1.15)&(r>.30);out[k]={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'pixels':int(m.sum()),'fraction':float(m.mean()),'meanRedWarm':float(r[m].mean())if m.any()else 0}
(p/'window-art-diagnostics.json').write_text(json.dumps({'region':[.45,.20,.90,.50],'warmThreshold':'R>1.25G, G>1.15B, R>.30','values':out,'scope':'Descriptive sRGB warm-pixel proxy in fixed normalized far city region, differing composition; not visible exact window count or art similarity. Candidate more sparse than old flat panes; reference points brighter.'},indent=2))
