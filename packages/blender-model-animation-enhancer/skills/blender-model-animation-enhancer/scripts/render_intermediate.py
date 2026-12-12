import zipfile, struct, json, sys, io, math, base64
import numpy as np
from numba import njit
from PIL import Image
from pathlib import Path
@njit(cache=True)
def render(vertices,colors,indices,angle,W,H,S):
 co,si=np.cos(angle),np.sin(angle); ce,se=np.cos(.12),np.sin(.12)
 v=np.empty_like(vertices)
 for i in range(len(v)):
  x,y,z=vertices[i]; qx=co*x-si*z;qz=si*x+co*z;v[i,0]=qx;v[i,1]=ce*y-se*qz;v[i,2]=se*y+ce*qz
 img=np.zeros((H,W,4),np.uint8); depth=np.full((H,W),-1e10,np.float32)
 for k in range(0,len(indices),3):
  i,j,l=indices[k:k+3];a,b,c=v[i],v[j],v[l];x0=W/2+a[0]*S;y0=H*.94-a[1]*S;x1=W/2+b[0]*S;y1=H*.94-b[1]*S;x2=W/2+c[0]*S;y2=H*.94-c[1]*S
  den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-8:continue
  u=b-a;w=c-a;nx=u[1]*w[2]-u[2]*w[1];ny=u[2]*w[0]-u[0]*w[2];nz=u[0]*w[1]-u[1]*w[0];ln=np.sqrt(nx*nx+ny*ny+nz*nz);light=.7+.3*abs((-.45*nx+.7*ny+.8*nz)/(1.155*max(1e-9,ln)))
  for yy in range(max(0,int(np.floor(min(y0,y1,y2)))),min(H,int(np.ceil(max(y0,y1,y2)))+1)):
   for xx in range(max(0,int(np.floor(min(x0,x1,x2)))),min(W,int(np.ceil(max(x0,x1,x2)))+1)):
    p=((y1-y2)*(xx+.5-x2)+(x2-x1)*(yy+.5-y2))/den;q=((y2-y0)*(xx+.5-x2)+(x0-x2)*(yy+.5-y2))/den;r=1-p-q
    if p<0 or q<0 or r<0:continue
    zz=p*a[2]+q*b[2]+r*c[2]
    if zz<=depth[yy,xx]:continue
    depth[yy,xx]=zz
    for ch in range(3):img[yy,xx,ch]=np.uint8(min(255,(p*colors[i,ch]+q*colors[j,ch]+r*colors[l,ch])*light))
    img[yy,xx,3]=255
 return img
z=zipfile.ZipFile(sys.argv[1]); meshes=[]
for i in range(16):
 b=z.read(f'walk/{i:02d}_full.glb'); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); bin=b[28+n:];p=j['meshes'][0]['primitives'][0]
 def read(idx,dtype,dim):
  a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']];start=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bin,dtype=dtype,count=a['count']*dim,offset=start).reshape((-1,dim))
 meshes.append((read(p['attributes']['POSITION'],'<f4',3),read(p['attributes']['COLOR_0'],'u1',4),read(p['indices'],'<u4',1).ravel()))
W,H=192,384;pages=[]
for direction in range(1,16,2):
 page=Image.new('RGBA',(W*4,H*4));ang=direction*math.tau/16
 for i,(v,c,idx) in enumerate(meshes):
  img=Image.fromarray(render(v,c,idx,ang,W,H,202));page.paste(img,((i%4)*W,(i//4)*H))
 out=io.BytesIO();page.save(out,format='WEBP',lossless=True,method=4);pages.append('data:image/webp;base64,'+base64.b64encode(out.getvalue()).decode())
 print(direction,len(out.getvalue()),flush=True)
Path(sys.argv[2]).write_text(json.dumps(dict(pages=pages,w=W,h=H,origin=[W/2,H*.94],fps=16,n=16)),encoding='utf-8')
