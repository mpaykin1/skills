"""Actual render comparisons; strict safe default only, no hidden pass."""
import json,sys,pathlib
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter
p=pathlib.Path(sys.argv[1])
def ssim(x,y,mask):
 x=x.astype(float)/255;y=y.astype(float)/255
 mu=gaussian_filter(x,(1.5,1.5,0)); mv=gaussian_filter(y,(1.5,1.5,0))
 vx=gaussian_filter(x*x,(1.5,1.5,0))-mu*mu;vy=gaussian_filter(y*y,(1.5,1.5,0))-mv*mv;cv=gaussian_filter(x*y,(1.5,1.5,0))-mu*mv
 a=((2*mu*mv+.01**2)*(2*cv+.03**2))/((mu*mu+mv*mv+.01**2)*(vx+vy+.03**2))
 return float(a[mask].mean())
def load(i,mode):return np.array(Image.open(p/f'{i}-{mode}.png').convert('RGBA'))
def composite(x):
 al=x[:,:,3:4].astype(float)/255
 return (al*x[:,:,:3]+(1-al)*np.array([35,42,49])).astype(np.uint8)
metrics=[];mont=Image.new('RGB',(1080,3*454),(35,42,49));dr=ImageDraw.Draw(mont)
for i in range(3):
 h,f,b=[load(i,m) for m in ['high','low-flat','low-baked']]
 alpha=h[:,:,3]>127;a= b[:,:,3]>127;mask=alpha|a
 iou=float((alpha&a).sum()/mask.sum());common=alpha&a
 H,F,B=map(composite,[h,f,b])
 rows={'view':i,'iou':iou,'ssim_full_flat':ssim(H,F,mask),'ssim_full_baked':ssim(H,B,mask),'mae_flat_common':float(np.abs(H.astype(float)-F)[common].mean()),'mae_baked_common':float(np.abs(H.astype(float)-B)[common].mean()),'changed_flat_vs_baked_rgb':int(np.any(F!=B,axis=-1).sum())}
 metrics.append(rows)
 for j,(mode,x) in enumerate(zip(['Source high','Low no bake','Low normal bake'],[H,F,B])):
  mont.paste(Image.fromarray(x),(j*360,i*454+30));dr.text((j*360+15,i*454+9),f'View {i+1}: {mode}',fill=(244,239,229))
report=json.loads((p/'native-proof.json').read_text());report['comparisons']=metrics;report['visual_pass_default']=all(x['iou']>=.995 and x['ssim_full_baked']>=.99 for x in metrics);report['decision']='CANDIDATE_ONLY' if report['visual_pass_default'] else 'HOLD_KEEP_MASTER';report['production_accepted']=False
report['reason']='New UV and normal bake diagnostic with neutral material; actual source PBR transfer, surface-distance, full model, collision, browser/iPhone still pending.'
(p/'comparison-proof.json').write_text(json.dumps(report,indent=2));mont.save(p/'comparison.jpg',quality=91)
print(json.dumps(report,indent=2))
