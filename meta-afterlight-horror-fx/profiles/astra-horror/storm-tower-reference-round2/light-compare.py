from PIL import Image
from pathlib import Path
import numpy as np,json,hashlib
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def metrics(path):
 a=np.asarray(Image.open(path).convert('RGB').resize((900,504)),dtype=float)/255
 l=a@np.array([.2126,.7152,.0722]);warm=((a[:,:,0]-a[:,:,2]>.065)&(a[:,:,0]>.15));cool=((a[:,:,2]-a[:,:,0]>.045)&(a[:,:,2]>.12))
 return {'frameSHA256':sha(path),'lumaMean':float(l.mean()),'p10':float(np.quantile(l,.1)),'median':float(np.quantile(l,.5)),'p90':float(np.quantile(l,.9)),'darkBelow0.16':float((l<.16).mean()),'brightAbove0.45':float((l>.45).mean()),'warmRatio':float(warm.mean()),'coolRatio':float(cool.mean()),'zoneMeans':[float(q.mean()) for q in np.array_split(l,3,axis=1)]}
p0='../storm-tower-r2/compact-frame-0.png';p1='compact-frame-0.png' if Path('compact-frame-0.png').exists() else 'accent-preview.png';ref='../owner-art-review/A05-private-reference.png';v1='../storm-tower-reference/compact-frame-0.png'
a=np.asarray(Image.open(p0).convert('RGB'),dtype=np.int16);b=np.asarray(Image.open(p1).convert('RGB'),dtype=np.int16);d=np.max(np.abs(a-b),axis=2);m=d>=3
out={'scope':'rec709 sRGB diagnostic, not artistic equivalence: private reference intentionally omitted','reference':metrics(ref),'rejected_v1':metrics(v1),'v2_no_accent':metrics(p0),'v2_accent':metrics(p1),'actual_matched_native_accent_differential':{'totalPixels':int(m.size),'pixelsWithAnyChannelDeltaAtLeast3':int(m.sum()),'rightThird':int(m[:,562:].sum()),'outsideRightThird':int(m[:,:562].sum()),'maximumDelta':int(d.max()),'meanAbsoluteRGB':float(np.abs(a-b).mean())}}
Path('light-comparison.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))
