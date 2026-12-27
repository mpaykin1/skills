import pathlib,json,hashlib
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
p=pathlib.Path(__file__).resolve().parent/'proof'
def ssim(a,b):
 a=a.astype(float);b=b.astype(float);ma=gaussian_filter(a,(1.5,1.5,0));mb=gaussian_filter(b,(1.5,1.5,0));va=gaussian_filter(a*a,(1.5,1.5,0))-ma*ma;vb=gaussian_filter(b*b,(1.5,1.5,0))-mb*mb;cov=gaussian_filter(a*b,(1.5,1.5,0))-ma*mb
 return float(np.mean((2*ma*mb+6.5025)*(2*cov+58.5225)/((ma*ma+mb*mb+6.5025)*(va+vb+58.5225))))
rows=[]
for a in sorted(p.glob('HQ-*.png')):
 b=p/('Compact-'+a.name[3:]); x=np.asarray(Image.open(a).convert('RGB'));y=np.asarray(Image.open(b).convert('RGB'));d=np.abs(x.astype(int)-y.astype(int));m=np.any(x!=x[0,0],axis=-1);n=np.any(y!=y[0,0],axis=-1);union=(m|n).sum();rows.append({'pose':a.name[3:-4],'ssim':ssim(x,y),'mae_rgb':float(d.mean()),'max_rgb':int(d.max()),'mask_iou':float((m&n).sum()/union),'hq_sha':hashlib.sha256(a.read_bytes()).hexdigest(),'compact_sha':hashlib.sha256(b.read_bytes()).hexdigest()})
assert len(rows)==16 and min(r['ssim'] for r in rows)>.995 and min(r['mask_iou'] for r in rows)>.998
res={'pairs':rows,'min_ssim':min(r['ssim'] for r in rows),'min_mask_iou':min(r['mask_iou'] for r in rows),'max_mae':max(r['mae_rgb'] for r in rows),'byte_exact':sum(r['hq_sha']==r['compact_sha'] for r in rows),'hq_bytes':(p/'META-GNM-Head-Atlas-HQ.html').stat().st_size,'compact_bytes':(p/'META-GNM-Head-Atlas-Compact.html').stat().st_size,'scope':'actual desktop Chromium SwiftShader offline file://; no physical iPhone performance claim'}
(p/'visual-proof.json').write_text(json.dumps(res,indent=2));print({k:v for k,v in res.items() if k!='pairs'})
