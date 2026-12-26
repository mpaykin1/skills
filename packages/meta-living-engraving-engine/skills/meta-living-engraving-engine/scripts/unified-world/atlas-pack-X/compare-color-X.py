"""Actual matched model-region comparisons; optional color-only candidate rejected unless every view passes."""
from pathlib import Path
import numpy as np,json
from PIL import Image
from scipy.ndimage import gaussian_filter
p=Path('color-qa')
def read(o,m,id,i,k):return np.asarray(Image.open(p/f'{o}-{m}-{id}-{i}-{k}.png').convert('RGB'),dtype=np.float64)
def ssim_map(a,b):
 c1=(.01*255)**2;c2=(.03*255)**2
 ma=gaussian_filter(a,(1.5,1.5,0),truncate=3.5);mb=gaussian_filter(b,(1.5,1.5,0),truncate=3.5)
 va=gaussian_filter(a*a,(1.5,1.5,0),truncate=3.5)-ma*ma;vb=gaussian_filter(b*b,(1.5,1.5,0),truncate=3.5)-mb*mb
 cov=gaussian_filter(a*b,(1.5,1.5,0),truncate=3.5)-ma*mb
 return ((2*ma*mb+c1)*(2*cov+c2))/((ma*ma+mb*mb+c1)*(va+vb+c2))
out=[]
for o in ['landscape','portrait']:
 for id in ['Archivist','mountain-17','rootwood-83','foundry-109']:
  for i in range(8):
   a=read(o,'old',id,i,'img');b=read(o,'color',id,i,'img');x=read(o,'old',id,i,'mask');y=read(o,'color',id,i,'mask')
   ma=np.max(np.abs(a-x),axis=2)>2;mb=np.max(np.abs(b-y),axis=2)>2;u=ma|mb;inter=ma&mb;assert u.sum()>300
   dif=np.abs(a-b);ss=ssim_map(a,b);r={'orientation':o,'id':id,'view':i,'macro':i>=6,'actual_model_pixels':int(u.sum()),'silhouette_iou':float(inter.sum()/u.sum()),'model_region_ssim':float(ss[u].mean()),'model_region_mae':float(dif[u].mean()),'full_frame_mae':float(dif.mean()),'background_changed_pixels':int(np.any(x!=y,axis=2).sum())}
   r['pass']=r['silhouette_iou']>=.995 and r['model_region_ssim']>=.99 and r['model_region_mae']<=1.5 and r['background_changed_pixels']==0;out.append(r)
summary={'scope':'same-resolution color-only WebP transcode, actual raster model masks and matched sides/macro; no geometry/normal/roughness/emission change','views':len(out),'passed':sum(x['pass']for x in out),'minimum_model_ssim':min(x['model_region_ssim']for x in out),'minimum_silhouette_iou':min(x['silhouette_iou']for x in out),'maximum_model_mae':max(x['model_region_mae']for x in out),'thresholds':{'ssim':.99,'iou':.995,'mae':1.5,'background_changed_pixels':0},'cases':out}
Path('color-quality-X.json').write_text(json.dumps(summary,indent=2));print({k:v for k,v in summary.items()if k!='cases'});print('failed',[(x['orientation'],x['id'],x['view'],round(x['model_region_ssim'],5),round(x['silhouette_iou'],5),round(x['model_region_mae'],3),x['background_changed_pixels'])for x in out if not x['pass']])
