from PIL import Image
from pathlib import Path
import json,numpy as np
from metrics import pair
f=Path('impostor-out');r=json.load(open(f/'receipt.json'));rows=[];sizes=[]
for i,e in enumerate(r['entries']):
 a=Image.open(f/f'{i}.png').convert('RGBA');size={}
 for k,kwargs in [('lossless',dict(lossless=True)),('q85',dict(quality=85)),('q65',dict(quality=65))]:
  p=f/f'{i}-{k}.webp';a.save(p,method=6,**kwargs);size[k]=p.stat().st_size
  if 'ref' in e:
   out=Image.new('RGBA',(512,512),(48,56,64,255));out.alpha_composite(Image.open(p).convert('RGBA'),(e['x'],e['y']))
   ref=Image.open(f/e['ref']).convert('RGB')
   rows.append(dict(i=i,codec=k,**pair(ref,out)))
 sizes.append(size)
o={'entries':len(sizes),'bytes':{k:sum(x[k] for x in sizes) for k in sizes[0]},'rows':rows,'byCodec':{k:{'minSSIM':min(x['ssim'] for x in rows if x['codec']==k),'minIoU':min(x['iou'] for x in rows if x['codec']==k)} for k in sizes[0]}}
json.dump(o,open(f/'metrics.json','w'),indent=2);print(o['entries'],o['bytes'],o['byCodec'])
