import json,math,random,bisect
import numpy as np
from pathlib import Path
P=Path(__file__).parent
inst=json.loads((P.parent/'neon-city-r9-climbers/source-instances.json').read_text()); signs=json.loads((P.parent/'neon-city-r9-climbers/source-signs.json').read_text())
w=json.loads((P.parent/'time-bridge-r1/r4-source/r4/world-manifest.json').read_text());meta=json.loads((P/'trees-packed.json').read_text());rng=random.Random(183917)
r=w['road'];bounds=[q['bounds'] for q in inst];road=lambda z:r['centerAmplitude1']*math.sin(z*r['f1'])+r['centerAmp2']*math.sin(z*r['f2']+r['phase'])
def H(x,z):
 u=.13*math.sin(x*.31+z*.13)+.09*math.cos(z*.39-x*.17)+.045*math.sin(x*1.13+z*1.61)
 under=any(lo[0]-.3<x<hi[0]+.3 and lo[2]-.3<z<hi[2]+.3 for lo,hi in bounds[:8]);h=(-.36 if under else -.2)+u*.38
 dx=abs(x-road(z))
 if -72<z<78 and dx<5.9:h=min(h,-.28-.10*max(0,1-dx/5.9)+u*.13)
 for q in w['footPads']:
  d=math.hypot(x-q['x'],z-q['z']);a=1-min(1,max(0,(d-q['inner'])/(q['outer']-q['inner'])));v=a*a*(3-2*a);h=h*(1-v)+q['y']*v
 return h
grid=[a*72+a*abs(a)**9*135 for a in [(i/180-.5)*2 for i in range(181)]]
def ground(x,z):
 i=bisect.bisect_right(grid,x)-1;j=bisect.bisect_right(grid,z)-1
 if not 0<=i<180 or not 0<=j<180:raise ValueError('outside ground')
 x0,x1=grid[i:i+2];z0,z1=grid[j:j+2];u=(x-x0)/(x1-x0);v=(z-z0)/(z1-z0);a=H(x0,z0);b=H(x0,z1);c=H(x1,z1);d=H(x1,z0)
 return (1-v)*a+(v-u)*b+u*c if v>=u else (1-u)*a+(u-v)*d+v*c
def distbox(x,z,b):
 lo,hi=b;return math.hypot(max(lo[0]-x,0,x-hi[0]),max(lo[2]-z,0,z-hi[2]))
out=[]
for district in range(8):
 box=bounds[district];lo,hi=box;side=-1 if (lo[0]+hi[0])/2<0 else 1
 # 1 dead tree, 1 recovering pine (short), 2 low shrubs; alternate variants.
 for slot,ty in enumerate([0,1,2,2]):
  var=meta['variants'][ty*3+(district+slot)%3]
  height=rng.uniform(4.4,6.1) if ty==0 else rng.uniform(2.8,4.15) if ty==1 else rng.uniform(.95,1.45)
  radius=max(.2,var['radius']*height+.12)
  candidates=[]
  for j in range(1200):
   # Find front and side of actual district with a preference toward its road side.
   x=rng.uniform(lo[0]-8,hi[0]+8);z=rng.uniform(lo[2]-6,hi[2]+6)
   dist=distbox(x,z,box)
   if not radius+.55<dist<8.4 or abs(x-road(z))<6.6+radius:continue
   sep=min(distbox(x,z,b) for i,b in enumerate(bounds) if i!=8)
   if sep<radius+.5:continue
   if any(math.hypot(x-o['x'],z-o['z'])<radius+o['radius']+.45 for o in out):continue
   if any(s['position'][1]<height+2 and math.hypot(x-s['position'][0],z-s['position'][2])<radius+max(1.3,s['scale']*2.4) for s in signs):continue
   if any(math.hypot(x-q['x'],z-q['z'])<q['outer']+radius+.12 for q in w['footPads']):continue
   y=ground(x,z)
   # Trunk root intersects actual mesh by 3cm; low bushes a little deeper.
   tilt=max(abs(ground(x+.12,z)-y),abs(ground(x-.12,z)-y),abs(ground(x,z+.12)-y),abs(ground(x,z-.12)-y))
   if tilt>.065:continue
   score=abs(x-road(z))*.22 + dist*.62 + abs(z-((lo[2]+hi[2])*.5))*.05 + rng.random()*3.8
   # Avoid repetitive rows: deliberately favor front/back variation.
   if slot==1:score+=max(0,z-(lo[2]+hi[2])*.5)*.03
   if district in (0,1) and slot==0:score+=abs(z-(hi[2]-4.5))*.27
   candidates.append((score,x,z,y,sep,tilt))
  if not candidates:raise ValueError(f'no safe root {district} {slot}')
  _,x,z,y,sep,tilt=min(candidates)
  p={'id':len(out),'district':district,'variant':var['id'],'kind':ty,'x':round(x,6),'z':round(z,6),'y':round(y-.035,6),'support':y,'height':round(height,5),'radius':radius,'yaw':rng.uniform(0,math.tau),'phase':rng.uniform(0,math.tau),'clearance':sep-radius,'rootTilt':tilt}
  out.append(p)
assert len(out)==32
for q in out:
 assert abs(ground(q['x'],q['z'])-q['y']-.035)<1e-5
 assert min(distbox(q['x'],q['z'],b) for i,b in enumerate(bounds) if i!=8)>q['radius']+.49
 print(q['district'],q['kind'],round(q['x'],2),round(q['z'],2),round(q['height'],2),round(q['clearance'],2))
(P/'placements.json').write_text(json.dumps({'plants':out,'source_districts':8,'roots':len(out),'road_minimum_clearance':min(abs(q['x']-road(q['z']))-q['radius'] for q in out),'source_minimum_clearance':min(q['clearance'] for q in out),'ground_method':'exact piecewise interpolation of original terrain triangles (180x180), terrain unchanged','root_sink_m':.035,'max_local_ground_delta':max(q['rootTilt'] for q in out)},indent=2))
