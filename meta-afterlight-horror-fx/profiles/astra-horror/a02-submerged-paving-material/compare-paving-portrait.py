from pathlib import Path
from hashlib import sha256
import json
from PIL import Image
import numpy as np
from scipy.ndimage import uniform_filter
P=Path(__file__).parent
r=json.loads((P/'portrait-receipt.json').read_text());assert r['status']=='SCOPED_PORTRAIT_CAPTURED'
def load(k):
 f=P/('private-metric-'+k+'.png');assert sha256(f.read_bytes()).hexdigest()==r['runs'][k]['frames']['hero']['png']
 x=np.array(Image.open(f).convert('RGB'),dtype=np.float64);assert x.shape==(844,390,3);return x
a,b=load('compact'),load('hq');v=np.abs(a-b)
# Canonical 7x7 uniform-window local RGB SSIM, sample covariance, data_range=255.
def filt(x):return uniform_filter(x,size=(7,7,1),mode='reflect')
aa,bb=filt(a),filt(b);fac=49/48;va=(filt(a*a)-aa**2)*fac;vb=(filt(b*b)-bb**2)*fac;cov=(filt(a*b)-aa*bb)*fac;c1=(255*.01)**2;c2=(255*.03)**2
ss=((2*aa*bb+c1)*(2*cov+c2))/((aa**2+bb**2+c1)*(va+vb+c2))
m={'scope':'candidate native HQ/compact portrait RGB at identical frozen gameplay pose; no artist/device acceptance','pixels':int(a.shape[0]*a.shape[1]),'changedPixels':int((v.max(axis=2)>0).sum()),'maxRGB':int(v.max()),'maeRGB':float(v.mean()),'localSSIM7x7RGB':float(ss[3:-3,3:-3,:].mean()),'ssimDefinition':'channel-mean 7x7 uniform sample-covariance SSIM, crop 3 pixels per edge, data_range 255, K1=.01 K2=.03. Not assertion of another method.'}
r['portraitComparison']=m;(P/'portrait-receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(m))
