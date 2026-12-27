import numpy as np,json,sys
from PIL import Image
from scipy.ndimage import gaussian_filter
def ssim(a,b):
 a=a.astype(float);b=b.astype(float);f=lambda x:gaussian_filter(x,(1.5,1.5,0),truncate=3.5);mu=f(a);nu=f(b);C1=6.5025;C2=58.5225
 return float(np.mean(((2*mu*nu+C1)*(2*(f(a*b)-mu*nu)+C2))/((mu*mu+nu*nu+C1)*(f(a*a)-mu*mu+f(b*b)-nu*nu+C2))))
for tag in sys.argv[1:]:
 out=[]
 from pathlib import Path
 for p in sorted(Path('qa/'+tag+'-frames').glob('*-source-*.png')):
  q=str(p).replace('-source-','-candidate-');a=np.array(Image.open(p).convert('RGB'));b=np.array(Image.open(q).convert('RGB'));bg=a[0,0];x=np.max(np.abs(a.astype('int16')-bg),axis=2)>5;y=np.max(np.abs(b.astype('int16')-bg),axis=2)>5;m=x|y;ys,xs=np.where(m);c=(slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1));d=np.abs(a.astype('int16')-b.astype('int16'));r={'frame':p.name,'ssim':ssim(a[c],b[c]),'iou':float((x&y).sum()/m.sum()),'mae':float(d[m].mean()),'maxdelta':int(d.max())};out.append(r)
 print(tag,len(out),'minSSIM',min(x['ssim'] for x in out),'minIoU',min(x['iou'] for x in out),'maxMAE',max(x['mae'] for x in out));json.dump(out,open('qa/'+tag+'-pixels.json','w'),indent=2)
