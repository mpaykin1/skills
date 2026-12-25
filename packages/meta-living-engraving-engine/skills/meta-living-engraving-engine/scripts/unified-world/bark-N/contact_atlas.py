"""Original localized contact occlusion from real accepted root/stone paths, not a painted shadow."""
import json,math,gzip,hashlib
from pathlib import Path
import numpy as np
import sys
sys.path.insert(0,str(Path('../terrain-M').resolve()))
from enrich import surface
q=json.load(open('../terrain-M/seed-9041/terrain-config.json'));layout=json.load(open('../world-layout-overgrown.json'));env=json.load(open('../environment-final/environment.json'));orig=json.load(open('../compact-paths/canopy-paths.json'))
g=q['grid'];W,H=288,324;X=g['X0'];Y=g['Y0'];SX=g['SX']*g['NX'];SY=g['SY']*g['NY'];dx=SX/W;dy=SY/H;A=np.zeros((H,W),np.float32);counts={'original_segments':0,'additional_segments':0,'new_root_segments':0,'stones':0,'samples':0,'rejected_elevated':0}
def projected(cx,cy,z,rx,ry,ang,power,kind):
 h=surface(q,cx,cy);gap=z-h-max(rx,ry)*.76
 if gap>.40:counts['rejected_elevated']+=1;return
 strength=(.26+.55*min(1,max(rx,ry)/.44))*max(0,min(1,1-gap/.40))*power
 if strength<.02:return
 radius=max(rx,ry)*2+.33;ix=int((cx-X)/dx);iy=int((cy-Y)/dy);rxi=math.ceil(radius/dx);ryi=math.ceil(radius/dy);x0=max(0,ix-rxi);x1=min(W,ix+rxi+1);y0=max(0,iy-ryi);y1=min(H,iy+ryi+1)
 if x1<=x0 or y1<=y0:return
 xx=X+(np.arange(x0,x1)+.5)*dx-cx;yy=Y+(np.arange(y0,y1)+.5)*dy-cy;xx,yy=np.meshgrid(xx,yy);c=math.cos(ang);s=math.sin(ang);u=xx*c+yy*s;v=-xx*s+yy*c
 d=np.sqrt((u/(rx+.10))**2+(v/(ry+.10))**2);m=np.exp(-np.square(d)*1.15)*strength
 A[y0:y1,x0:x1]=np.maximum(A[y0:y1,x0:x1],m);counts['samples']+=1
def paths(records,scale,offset,kind):
 for r in records:
  if r[0]=='generic':_,p,rr,*_=r
  elif r[0]=='branch':
   _,a,b,bend,k,rad,*_=r;p=[[a[j]*(1-t)+b[j]*t+bend[j]*math.sin(math.pi*t) for j in range(3)] for t in np.linspace(0,1,k)];rr=[rad*(1-.88*i/(k-1))**.83 for i in range(k)]
  else:continue
  p=[[u*scale[i]+offset[i] for i,u in enumerate(x)] for x in p]
  for j,(a,b) in enumerate(zip(p,p[1:])):
   length=math.dist(a,b);steps=max(1,math.ceil(length/.20));counts[kind]+=1
   for t in np.linspace(0,1,steps+1):
    x,y,z=[a[i]*(1-t)+b[i]*t for i in range(3)];rad=(rr[j]*(1-t)+rr[j+1]*t)*sum(scale)/3
    if rad<.075:continue
    projected(x,y,z,rad,min(rad*.95,.7),math.atan2(b[1]-a[1],b[0]-a[0]),.9,kind)
for name,records in orig.items():
 if not (name.startswith('Gnarled tree') or name.startswith('Ground root')):continue
 try:n=name.split()[-1];off=layout['tree_offsets'][n]
 except (KeyError,IndexError):off=[0,0]
 paths(records,[2.65,2.25,1.48],[off[0],off[1],0],'original_segments')
for name,records in env['path_records'].items():
 if 'Weaving branches' in name or 'Living crossing' in name or 'Ground root' in name:paths(records,[1,1,1],[0,0,0],'additional_segments')
for p in q['roots']:
 paths([['generic',[v[:3] for v in p],[v[3] for v in p],8,0,.13]],[1,1,1],[0,0,0],'new_root_segments')
for a in q['rocks']:
 x,y,z=a['p'];sx,sy,sz=a['scale'];projected(x,y,z,sx*.82,sy*.82,a['angle'],.92,'stones');counts['stones']+=1
# Stored attenuation, continuous local darkening; no opacity or artificial black shadow.
mask=np.rint(np.clip(1-A*.80,0,1)*255).astype(np.uint8);assert mask.min()>75
Path('contact-mask.bin').write_bytes(mask.tobytes())
from PIL import Image
Image.fromarray(mask,'L').save('contact-mask.png')
stats={'width':W,'height':H,'bounds':[X,Y,SX,SY],'min':int(mask.min()),'max':int(mask.max()),'affected_texels':int(np.count_nonzero(mask<254)),'raw_sha256':hashlib.sha256(mask.tobytes()).hexdigest(),'counts':counts}
Path('contact-mask-proof.json').write_text(json.dumps(stats,indent=2));print(stats)
