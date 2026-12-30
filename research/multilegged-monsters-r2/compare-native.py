import numpy as np, json,pathlib
from PIL import Image
from scipy.ndimage import gaussian_filter
def structural_similarity(a,b,channel_axis=2,data_range=255):
 a=a.astype('f8');b=b.astype('f8');u=gaussian_filter(a,[1.5,1.5,0]);v=gaussian_filter(b,[1.5,1.5,0]);v1=gaussian_filter(a*a,[1.5,1.5,0])-u*u;v2=gaussian_filter(b*b,[1.5,1.5,0])-v*v;cov=gaussian_filter(a*b,[1.5,1.5,0])-u*v
 return ((2*u*v+6.5025)*(2*cov+58.5225)/((u*u+v*v+6.5025)*(v1+v2+58.5225))).mean()
p=pathlib.Path.cwd();results=[]
for o in ['landscape','portrait']:
 for c,k,a,t in [(4,'base','walk',.32),(6,'head','attack',.57),(6,'spined','run',.27)]:
  fn=f'{c}-{k}-{a}-{t:.2f}.png';A=np.array(Image.open(p/f'{o}-hq-{fn}').convert('RGB'));B=np.array(Image.open(p/f'{o}-compact-{fn}').convert('RGB'))
  # Crop to visible subject/shadow using difference to the far-left/right background on each row.
  bg=(A[:,:12].astype('f4').mean(1)+A[:,-12:].astype('f4').mean(1))*.5
  ma=np.max(abs(A.astype('f4')-bg[:,None,:]),axis=2)>22;mb=np.max(abs(B.astype('f4')-bg[:,None,:]),axis=2)>22;union=ma|mb
  ys,xs=np.where(union);y0=max(0,ys.min()-4);y1=min(A.shape[0],ys.max()+5);x0=max(0,xs.min()-4);x1=min(A.shape[1],xs.max()+5)
  aa=A[y0:y1,x0:x1];bb=B[y0:y1,x0:x1];diff=abs(aa.astype('i2')-bb.astype('i2'))
  results.append({'orientation':o,'count':c,'variant':k,'action':a,'ssim':float(structural_similarity(aa,bb,channel_axis=2,data_range=255)),'iou':float((ma&mb).sum()/union.sum()),'mae':float(diff.mean()),'p95':float(np.percentile(diff,95))})
print(results);(p/'visual-compare.json').write_text(json.dumps(results,indent=2))
