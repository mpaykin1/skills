from PIL import Image
import numpy as np,json,hashlib,math
from pathlib import Path as P
d=P('/tmp/a02-c13-pane-native-r2');ref=P('/tmp/a02-c09-c15-c30-native')
q=json.load(open(d/'native-C13-receipt.json'))
sh=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
# Pre-frozen exact original source world bound from CPU inventory, not fitted to changed pixels.
bb=[[-0.7065063714981079,4.594750025272369,-31.334999999999997],[0.05269002914428711,5.674442687034607,-31.334999999999997]]
w,h=844,490;_,cam,angles=q['macroCamera'];assert angles==[0,0]
f=h/(2*math.tan(math.radians(57)/2));pts=[]
for x in (bb[0][0],bb[1][0]):
 for y in (bb[0][1],bb[1][1]):
  z=bb[0][2];pts.append((w/2+(x-cam[0])*f/(cam[2]-z),h/2-(y-cam[1])*f/(cam[2]-z)))
roi=[math.floor(min(p[0] for p in pts)),math.floor(min(p[1] for p in pts)),math.ceil(max(p[0] for p in pts)),math.ceil(max(p[1] for p in pts))]
def compare(a,b):
 x=np.array(Image.open(d/(a+'.png')).convert('RGBA'),dtype=np.int16);y=np.array(Image.open(d/(b+'.png')).convert('RGBA'),dtype=np.int16);z=np.abs(x-y).max(axis=2);yy,xx=np.where(z>0);ys,xs=np.where(z>=3)
 bbox=lambda x,y:[int(x.min()),int(y.min()),int(x.max()),int(y.max())] if len(x) else None
 r={'all':len(xx),'gte3':len(xs),'bbox':bbox(xx,yy),'bbox3':bbox(xs,ys),'max':int(z.max())}
 if a=='macro-off':r['outsideOriginalProjectedPane']=int(((xx<roi[0])|(xx>roi[2])|(yy<roi[1])|(yy>roi[3])).sum())
 return r
pairs=[('hero-off','hero-on'),('macro-off','macro-on'),('side-off','side-on'),('macro-on','macro-reon'),('side-on','side-reon'),('hero-off','hero-reoff'),('hero-on','hero-reon')]
m={a+'--'+b:compare(a,b) for a,b in pairs}
r={'scope':'actual saved Native WebGL matched RGBA independent pixel receipt, source-derived original pane ROI','rectFromExactSourceBounds':roi,'bounds':bb,'macroCamera':q['macroCamera'],'pairs':m,'oldReflectionOffExact':sh(d/'reflection-off.png')==sh(ref/'reflection-off.png'),'oldReflectionReonExact':sh(d/'reflection-reon.png')==sh(ref/'reflection-reon.png'),'frames':q['frames']}
assert m['macro-off--macro-on']['outsideOriginalProjectedPane']==0 and m['side-off--side-on']['bbox3']==[421,60,422,413] and r['oldReflectionOffExact'] and r['oldReflectionReonExact']
P('/tmp/C13-native-r2-pixels.json').write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps({k:v for k,v in r.items() if k!='frames'},indent=2))
