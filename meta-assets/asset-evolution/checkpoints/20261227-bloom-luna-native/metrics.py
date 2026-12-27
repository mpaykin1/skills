from PIL import Image
import numpy as np,json,pathlib
from scipy.ndimage import uniform_filter
root=pathlib.Path('.')
def ssim(a,b):
 a=a.astype('f8');b=b.astype('f8');S=(7,7,1)
 u=uniform_filter(a,S);v=uniform_filter(b,S)
 aa=(uniform_filter(a*a,S)-u*u)*(49/48);bb=(uniform_filter(b*b,S)-v*v)*(49/48);ab=(uniform_filter(a*b,S)-u*v)*(49/48)
 s=(2*u*v+6.5025)*(2*ab+58.5225)/((u*u+v*v+6.5025)*(aa+bb+58.5225))
 return float(s[3:-3,3:-3].mean())
r=[]
for f in sorted(root.glob('hair-*.png')):
 a=np.asarray(Image.open(f.with_name(f.name.replace('hair','exact'))).convert('RGB'));b=np.asarray(Image.open(f).convert('RGB'));bg=np.array([23,36,43]);
 # renderer output constant background chosen from native pixel (avoid clipped subject corner)
 pix,count=np.unique(a.reshape(-1,3),axis=0,return_counts=True);bg=pix[count.argmax()];
 m=np.any(a!=bg,axis=2);n=np.any(b!=bg,axis=2);u=m|n;yy,xx=np.where(u);box=np.s_[yy.min():yy.max()+1,xx.min():xx.max()+1];delta=np.abs(a.astype(float)-b.astype(float));d={'frame':f.name,'ssim':ssim(a[box],b[box]),'silhouetteIoU':float((m&n).sum()/u.sum()),'subjectMAE':float(delta[u].mean()),'maxRGBDelta':float(delta.max())};r.append(d);print(d)
pathlib.Path('metrics.json').write_text(json.dumps(r,indent=2))
