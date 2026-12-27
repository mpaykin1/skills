from PIL import Image
import numpy as np,json
from scipy.ndimage import gaussian_filter
def metric(a,b):
    a=np.asarray(Image.open(a).convert('RGB'),np.float64); b=np.asarray(Image.open(b).convert('RGB'),np.float64)
    if a.shape!=b.shape: raise ValueError('comparison dimensions')
    x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y
    ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))
    return {'ssim':float(ss.mean()),'mae':float(np.mean(np.abs(a-b))),'changedPixels':int(np.any(a!=b,axis=2).sum()),'pixels':int(a.shape[0]*a.shape[1])}
out={'hq_vs_compact':[],'initial_vs_batched':[]}
for i in range(3):
    out['hq_vs_compact'].append(metric(f'hq-ref-{i}.png',f'compact-ref-{i}.png'))
    out['initial_vs_batched'].append(metric(f'prebatch/compact-ref-{i}.png',f'compact-ref-{i}.png'))
print(json.dumps(out,indent=2));json.dump(out,open('pixel-proof-reference.json','w'),indent=2)
