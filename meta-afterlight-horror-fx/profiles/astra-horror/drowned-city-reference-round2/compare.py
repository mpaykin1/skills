from PIL import Image
import numpy as np,json
from scipy.ndimage import gaussian_filter
def metric(a,b):
    a=np.asarray(Image.open(a).convert('RGB'),np.float64); b=np.asarray(Image.open(b).convert('RGB'),np.float64)
    if a.shape!=b.shape: raise ValueError('comparison dimensions')
    x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y
    ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))
    return {'ssim':float(ss.mean()),'mae':float(np.mean(np.abs(a-b))),'changedPixels':int(np.any(a!=b,axis=2).sum()),'pixels':int(a.shape[0]*a.shape[1])}
out={'hq_vs_compact':[],'near_batch_gate':metric('batch-default.png','batch-near-unbatched.png')}
for i in range(3):out['hq_vs_compact'].append(metric(f'hq-ref-{i}.png',f'compact-ref-{i}.png'))
def luma(f):
 a=np.asarray(Image.open(f).convert('RGB'),np.float64)/255.;l=a@np.array([.2126,.7152,.0722]);return {'mean':float(l.mean()),'median':float(np.median(l)),'darkBelow016':float((l<.16).mean()),'leftThirdMean':float(l[:,:l.shape[1]//3].mean())}
out['descriptive_luma']={'round1':luma('../drowned-city-reference/compact-ref-0.png'),'round2':luma('compact-ref-0.png'),'reference_parent_sample':{'mean':.163,'median':.139,'darkBelow016':.578,'leftThirdMean':.138}}
print(json.dumps(out,indent=2));json.dump(out,open('pixel-proof-round2.json','w'),indent=2)
