import json,sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter,binary_erosion,binary_fill_holes,label
def ssim(a,b):
 a=a.astype(float);b=b.astype(float);f=lambda x:gaussian_filter(x,(1.5,1.5,0),truncate=3.5);mu=f(a);nu=f(b);C1=6.5025;C2=58.5225
 return float(np.mean(((2*mu*nu+C1)*(2*(f(a*b)-mu*nu)+C2))/((mu*mu+nu*nu+C1)*(f(a*a)-mu*mu+f(b*b)-nu*nu+C2))))
def compare(a,b):
 a=np.asarray(a.convert('RGB'));b=np.asarray(b.convert('RGB'));bg=a[0,0];x=np.max(np.abs(a.astype('int16')-bg),axis=2)>5;y=np.max(np.abs(b.astype('int16')-bg),axis=2)>5;m=x|y;ys,xs=np.where(m);c=(slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1));d=np.abs(a.astype('int16')-b.astype('int16'))
 # visible geometry coverage, excluding a 1 pixel boundary around source
 sourceInterior=binary_erosion(x,iterations=1);holes=sourceInterior&~y
 filledSource=binary_fill_holes(x);trueHoles=filledSource&~x;falseFilled=trueHoles&y
 return dict(ssim=ssim(a[c],b[c]),iou=float((x&y).sum()/m.sum()),mae=float(d[m].mean()),missing=int((x&~y).sum()),sourcePixels=int(x.sum()),spurious=int((y&~x).sum()),interiorMissing=int(holes.sum()),interiorPix=int(sourceInterior.sum()),artificialHoleComponents=int(label(holes)[1]),trueHolePixels=int(trueHoles.sum()),falseFilledTrueHoles=int(falseFilled.sum()))
for folder in sys.argv[1:]:
 f=Path(folder);r=json.load(open(f/'receipt.json'));rows=[]
 for j,e in enumerate(r['entries']):
  for p in e['pairs']:
   rows.append(dict(i=j,pose=e.get('pose',j),res=e.get('res',160),clip=e['clip'],t=e['t'],zoom=p['z'],view=p['v'],el=p.get('el',.36),**compare(Image.open(f/p['3d']['file']),Image.open(f/p['stack']['file']))))
 summary={}
 for res in sorted({x['res'] for x in rows}):
  a=[x for x in rows if x['res']==res];summary[res]={}
  for z in sorted({x['zoom'] for x in a}):
   b=[x for x in a if x['zoom']==z];summary[res][z]={'pairs':len(b),'minSSIM':min(x['ssim'] for x in b),'medianSSIM':float(np.median([x['ssim'] for x in b])),'minIoU':min(x['iou'] for x in b),'interiorMissing':sum(x['interiorMissing'] for x in b),'interiorPix':sum(x['interiorPix'] for x in b),'missing':sum(x['missing'] for x in b),'sourcePixels':sum(x['sourcePixels'] for x in b),'spurious':sum(x['spurious'] for x in b),'trueHolePixels':sum(x['trueHolePixels'] for x in b),'falseFilledTrueHoles':sum(x['falseFilledTrueHoles'] for x in b)}
 print(folder,summary);json.dump({'rows':rows,'summary':summary},open(f/'coverage.json','w'),indent=2)
