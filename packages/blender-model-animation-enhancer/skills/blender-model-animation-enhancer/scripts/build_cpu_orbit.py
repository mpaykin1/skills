from pathlib import Path
import base64,json,sys,io,math
import numpy as np,trimesh
from PIL import Image
from numba import njit
@njit(cache=True)
def raster(im,depth,T,C):
 h,w=depth.shape
 for i in range(len(T)):
  a,b,c=T[i];den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-8:continue
  for y in range(max(0,int(math.floor(min(a[1],b[1],c[1])))),min(h-1,int(math.ceil(max(a[1],b[1],c[1]))))+1):
   for x in range(max(0,int(math.floor(min(a[0],b[0],c[0])))),min(w-1,int(math.ceil(max(a[0],b[0],c[0]))))+1):
    u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den;v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den;q=1-u-v
    if min(u,v,q)<-1e-5:continue
    z=u*a[2]+v*b[2]+q*c[2]
    if z>=depth[y,x]:continue
    depth[y,x]=z
    for k in range(3):im[y,x,k]=C[i,k]
    im[y,x,3]=255
src=Path(sys.argv[1]);out=Path(sys.argv[2]);poses=[]
for p in sorted(src.glob('*_full.glb')):
 m=trimesh.load(p,force='scene').to_geometry();poses.append((m.vertices[m.faces],m.visual.vertex_colors[m.faces,:3].mean(axis=1).astype(np.uint8)))
assert len(poses)==16
W,H,S=256,448,200; pages=[]
for a in range(8):
 angle=math.tau*a/8+math.pi/8; elev=.18; right=np.array([math.cos(angle),0,-math.sin(angle)]);view=np.array([math.sin(angle)*math.cos(elev),math.sin(elev),math.cos(angle)*math.cos(elev)]);B=np.array([right,-np.cross(view,right),-view]);sheet=Image.new('RGBA',(W*4,H*4))
 for i,(v,col) in enumerate(poses):
  q=v@B.T;q[:,:,:2]=q[:,:,:2]*S+[W/2,390];im=np.zeros((H,W,4),np.uint8);depth=np.full((H,W),1e10);raster(im,depth,q,col);sheet.paste(Image.fromarray(im),(i%4*W,i//4*H))
 b=io.BytesIO();sheet.save(b,'WEBP',lossless=True,method=2,exact=True);pages.append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode());print(a,len(b.getvalue()),flush=True)
html=Path(__file__).with_name('cpu-orbit.template.html').read_text().replace('/*__PAGES__*/[]',json.dumps(pages,separators=(',',':')));out.write_text(html)
