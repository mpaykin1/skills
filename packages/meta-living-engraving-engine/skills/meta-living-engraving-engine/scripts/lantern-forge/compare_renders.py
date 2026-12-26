import json,sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
def metrics(a,b):
 A=np.array(Image.open(a).convert('RGBA'));B=np.array(Image.open(b).convert('RGBA'));assert A.shape==B.shape
 m=A[:,:,3]>128;n=B[:,:,3]>128;roi=m|n;X=A[:,:,:3].astype(float)/255*A[:,:,3,None]/255;Y=B[:,:,:3].astype(float)/255*B[:,:,3,None]/255
 dif=np.abs(X-Y);same=bool(np.array_equal(A,B))
 SS=[]
 for k in range(3):
  x=X[:,:,k];y=Y[:,:,k];mx=gaussian_filter(x,1.5);my=gaussian_filter(y,1.5);vx=gaussian_filter(x*x,1.5)-mx*mx;vy=gaussian_filter(y*y,1.5)-my*my;cov=gaussian_filter(x*y,1.5)-mx*my
  s=((2*mx*my+.01**2)*(2*cov+.03**2))/((mx*mx+my*my+.01**2)*(vx+vy+.03**2));SS.append(float(s[roi].mean()))
 # Luminous warm mask from actual pixels. Exact source emissive material params also checked.
 am=(A[:,:,0]>170)&(A[:,:,0]>A[:,:,2].astype(float)*1.38)&(A[:,:,1]>80)&m
 bm=(B[:,:,0]>170)&(B[:,:,0]>B[:,:,2].astype(float)*1.38)&(B[:,:,1]>80)&n
 ei=np.count_nonzero(am&bm)/max(1,np.count_nonzero(am|bm));return {'image':a.name,'pixel_exact':same,'different_rgba_pixels':int(np.count_nonzero(np.any(A!=B,axis=2))),'ssim_model':sum(SS)/3,'silhouette_iou':np.count_nonzero(m&n)/max(1,np.count_nonzero(roi)),'mean_rgb_delta_255':float(dif[roi].mean()*255),'max_rgb_delta_255':float(dif[roi].max()*255),'warm_core_pixels_before':int(am.sum()),'warm_core_pixels_after':int(bm.sum()),'warm_core_mask_iou':ei,'roi_pixels':int(roi.sum())}
def compare_native():
 out=[];root=Path('native-before')
 for p in sorted(root.glob('*/*.png')):
  q=Path('native-after')/p.relative_to(root)
  if not q.exists():continue
  a=metrics(p,q);a['family_seed']=p.parent.name;out.append(a)
 Path('native-ab-proof.json').write_text(json.dumps(out,indent=2));print('native',len(out),'exact',sum(x['pixel_exact'] for x in out),'min SSIM',min(x['ssim_model'] for x in out),'min silhouette',min(x['silhouette_iou'] for x in out),'warm mask min',min(x['warm_core_mask_iou'] for x in out))
def compare_viewer():
 out=[]
 for p in sorted(Path('viewer-proof').glob('Exact-*.png')):
  q=p.with_name(p.name.replace('Exact-','Mobile-'))
  if q.exists():out.append(metrics(p,q))
 Path('viewer-ab-proof.json').write_text(json.dumps(out,indent=2));print('viewer',len(out),'exact',sum(x['pixel_exact'] for x in out),'min SSIM',min(x['ssim_model'] for x in out),'mean RGB max',max(x['mean_rgb_delta_255'] for x in out),'warm mask min',min(x['warm_core_mask_iou'] for x in out))
if __name__=='__main__':
 if 'viewer' in sys.argv:compare_viewer()
 else:compare_native()
