import json, numpy as np
from PIL import Image,ImageDraw,ImageFont,features
from scipy.ndimage import gaussian_filter
from pathlib import Path
def ssim(a,b):
 a=a.astype(float);b=b.astype(float);f=lambda x:gaussian_filter(x,(1.5,1.5,0),truncate=3.5);mu=f(a);nu=f(b);C1=6.5025;C2=58.5225
 return float(np.mean(((2*mu*nu+C1)*(2*(f(a*b)-mu*nu)+C2))/((mu*mu+nu*nu+C1)*(f(a*a)-mu*mu+f(b*b)-nu*nu+C2))))
def pair(a,b):
 a=np.asarray(a.convert('RGB'));b=np.asarray(b.convert('RGB'));bg=a[0,0];x=np.max(np.abs(a.astype('int16')-bg),axis=2)>5;y=np.max(np.abs(b.astype('int16')-bg),axis=2)>5;m=x|y;ys,xs=np.where(m);c=(slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1));d=np.abs(a.astype('int16')-b.astype('int16'));return dict(ssim=ssim(a[c],b[c]),iou=float((x&y).sum()/m.sum()),mae=float(d[m].mean()))
def evaluate(folder):
 f=Path(folder);r=json.load(open(f/'receipt.json'));rows=[];enc=[]
 for i,e in enumerate(r['entries']):
  a=Image.open(f/f'{i}.png').convert('RGBA');size={}
  for lab,args in [('lossless',dict(lossless=True,method=6)),('q85',dict(quality=85,method=6)),('q65',dict(quality=65,method=6))]:
   a.save(f/f'{i}-{lab}.webp',**args);p=f/f'{i}-{lab}.webp';size[lab]=p.stat().st_size
   b=np.array(Image.open(p).convert('RGBA'));aa=np.array(a);m=aa[:,:,3]>0
   size[lab+'_alphaExact']=bool(np.array_equal(aa[:,:,3],b[:,:,3]));size[lab+'_rgbMAE']=float(np.abs(aa.astype('int16')[:,:,:3]-b.astype('int16')[:,:,:3])[m].mean())
  size['png']=(f/f'{i}.png').stat().st_size;enc.append(size)
  for p in e['pairs']:
   rows.append(dict(clip=e['clip'],t=e['t'],zoom=p['z'],view=p['v'],**pair(Image.open(f/p['3d']['file']),Image.open(f/p['stack']['file'])),sourceDraws=p['3d']['calls'],stackDraws=p['stack']['calls'],sourceTriangles=p['3d']['triangles'],stackTriangles=p['stack']['triangles']))
 out={'folder':folder,'poseCount':len(enc),'errors':r['errs'],'codec':features.version('webp'),'bytes':{k:sum(x[k] for x in enc) for k in ['png','lossless','q85','q65']},'enc':enc,'rows':rows,'byZoom':{str(z):dict(minSSIM=min(x['ssim'] for x in rows if x['zoom']==z),medianSSIM=float(np.median([x['ssim'] for x in rows if x['zoom']==z])),minIoU=min(x['iou'] for x in rows if x['zoom']==z),maxMAE=max(x['mae'] for x in rows if x['zoom']==z)) for z in sorted({x['zoom'] for x in rows})}}
 json.dump(out,open(f/'metrics.json','w'),indent=2);print(folder,out['poseCount'],out['bytes'],out['byZoom']);return out
if __name__=='__main__':
 import sys
 for f in sys.argv[1:]:evaluate(f)
