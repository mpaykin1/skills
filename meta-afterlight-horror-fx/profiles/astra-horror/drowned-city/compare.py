import numpy as np,json
from PIL import Image
from scipy.ndimage import gaussian_filter
def ssim(a,b):
 a=a.astype(float);b=b.astype(float);f=lambda x:gaussian_filter(x,(1.5,1.5,0),truncate=3.5);mu=f(a);nu=f(b);C1=6.5025;C2=58.5225;return float(np.mean(((2*mu*nu+C1)*(2*(f(a*b)-mu*nu)+C2))/((mu*mu+nu*nu+C1)*(f(a*a)-mu*mu+f(b*b)-nu*nu+C2))))
pairs={}
for aa,bb in [('unbatched','hq'),('hq','compact')]:
 results=[]
 for i in ['0','1','2','3','4','portrait','inspect-0','plate-masonry','plate-ceiling','plate-plaster-shell']:
  a=np.array(Image.open(aa+'-'+i+'.png').convert('RGB'));b=np.array(Image.open(bb+'-'+i+'.png').convert('RGB'));results.append({'frame':i,'ssim':ssim(a,b),'mae':float(np.abs(a.astype(float)-b).mean()),'colorStd':float(a.std())})
 pairs[aa+'-'+bb]=results
 print(aa,bb,'minSSIM',min(x['ssim'] for x in results),'maxMAE',max(x['mae'] for x in results),[(x['frame'],round(x['ssim'],6)) for x in results])
json.dump(pairs,open('pixel-proof.json','w'),indent=2)
r=json.load(open('proof.json'))
for m,a in r.items():print(m,a['coldReadyMs'],a['state']['staticBatch'],a['state']['surfaceDigest'],a['frames'][0]['stats'],a['directTaps'])
