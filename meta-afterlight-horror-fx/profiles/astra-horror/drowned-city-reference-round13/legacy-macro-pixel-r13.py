import json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
def metric(a,b):
 a=np.asarray(Image.open(a).convert('RGB'),np.float64);b=np.asarray(Image.open(b).convert('RGB'),np.float64);assert a.shape==b.shape
 x=gaussian_filter(a,(1.5,1.5,0));y=gaussian_filter(b,(1.5,1.5,0));v=gaussian_filter(a*a,(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,(1.5,1.5,0))-x*y
 ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225));return {'ssim':float(ss.mean()),'mae':float(np.abs(a-b).mean()),'changedPixels':int(np.any(a!=b,axis=2).sum())}
c=json.load(open('legacy-native-r13.json'));q=json.load(open('legacy-hq-native-r13.json'));out={}
for k,r in q.items():
 out[k]={}
 for n,v in r['roles'].items():
  a='legacy-'+n+'-neutral.png';b='legacy-'+k+'-'+n+'-neutral.png';m=metric(a,b);m['sourceAttrExact']=c['roles'][n]['digest']==v['digest'];m['sourceDistanceDelta']=abs(c['roles'][n]['sample']['dist']-v['sample']['dist']);m['compactFrame']=c['roles'][n]['on'];m['comparisonFrame']=v['frame'];out[k][n]=m
json.dump({'scope':'Exact actual source mesh sample, same camera and neutral directional light at full768 map allocation','pairs':out,'minimumSSIM':{k:min(v['ssim']for v in x.values())for k,x in out.items()},'exactPairs':{k:sum(v['changedPixels']==0 for v in x.values())for k,x in out.items()},'nativeErrors':{k:r['errors']for k,r in q.items()}},open('legacy-macro-pixel-r13.json','w'),indent=2)
