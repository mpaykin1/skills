import concurrent.futures, time,json
from PIL import Image
from pathlib import Path
f=Path('timeline-out')
def encode(i):
 p=f/f'{i}.png'
 while not p.exists():time.sleep(.3)
 im=Image.open(p).convert('RGBA')
 d={}
 for tag,kwargs in [('q85',dict(quality=85)),('q65',dict(quality=65)),('lossless',dict(lossless=True))]:
  out=f/f'{i}-{tag}.webp';im.save(out,method=4,**kwargs);d[tag]=out.stat().st_size
 d['png']=p.stat().st_size
 return d
# 20+20+22+22 source frames at 12 Hz
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:r=list(pool.map(encode,range(84)))
print({k:sum(x[k] for x in r) for k in r[0]})
json.dump(r,open(f/'encoded.json','w'),indent=2)
