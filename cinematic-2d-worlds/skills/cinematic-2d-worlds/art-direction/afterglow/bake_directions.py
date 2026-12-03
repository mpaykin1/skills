"""CPU atlas from unchanged original full GLB poses. No GPU or third-party downloads."""
import sys,io,json,base64
from pathlib import Path
import numpy as np,trimesh
from numba import njit
from PIL import Image
@njit(cache=True)
def raster(v,f,c,n,w,h,scale,ox,oy):
 depth=np.full((h,w),-1e9); color=np.zeros((h,w,4),np.uint8); surf=np.zeros((h,w,4),np.uint8)
 for k in range(len(f)):
  a,b,d=f[k];x0=v[a,0]*scale+ox;y0=oy-v[a,1]*scale;x1=v[b,0]*scale+ox;y1=oy-v[b,1]*scale;x2=v[d,0]*scale+ox;y2=oy-v[d,1]*scale
  den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-8:continue
  for y in range(max(0,int(np.floor(min(y0,y1,y2)))),min(h,int(np.ceil(max(y0,y1,y2)))+1)):
   for x in range(max(0,int(np.floor(min(x0,x1,x2)))),min(w,int(np.ceil(max(x0,x1,x2)))+1)):
    p=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;q=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;r=1-p-q
    if min(p,q,r)<-1e-6:continue
    z=p*v[a,2]+q*v[b,2]+r*v[d,2]
    if z<=depth[y,x]:continue
    depth[y,x]=z
    for j in range(3):color[y,x,j]=np.uint8(max(0,min(255,p*c[a,j]+q*c[b,j]+r*c[d,j])))
    normal=n[k].copy()
    if normal[2]<0:normal=-normal
    surf[y,x,0]=np.uint8(max(0,min(255,(normal[0]*.5+.5)*255)));surf[y,x,1]=np.uint8(max(0,min(255,(normal[1]*.5+.5)*255)));surf[y,x,2]=np.uint8(max(0,min(255,(z+.5)*255)));surf[y,x,3]=255;color[y,x,3]=255
 return color,surf

def main():
 src=Path(sys.argv[1]);out=Path(sys.argv[2]);w,h,scale,ox,oy=100,188,100,50,180; pages={}
 for direction in (2,-2):
  for page in range(2):
   a=Image.new('RGBA',(w*4,h*2));s=a.copy()
   for i in range(8):
    idx=page*8+i;m=trimesh.load(src/f'{idx:02d}_full.glb',force='mesh',process=False);v=np.asarray(m.vertices);v=np.stack([(direction/2)*v[:,0],v[:,1],(direction/2)*v[:,2]],axis=1);n=np.cross(v[m.faces[:,1]]-v[m.faces[:,0]],v[m.faces[:,2]]-v[m.faces[:,0]]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-10);c=np.asarray(m.visual.vertex_colors);rgb,surface=raster(v,np.asarray(m.faces),c,n,w,h,scale,ox,oy);a.paste(Image.fromarray(rgb),(i%4*w,i//4*h));s.paste(Image.fromarray(surface),(i%4*w,i//4*h))
   for name,img in [('albedo',a),('surface',s)]:
    f=io.BytesIO();img.save(f,format='PNG',optimize=True);pages[f'{name}-{direction}-{page}']='data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()
 out.write_text(json.dumps({'n':16,'w':w,'h':h,'scale':scale,'origin':[ox,oy],'stride':.66,'pages':pages},separators=(',',':')))
if __name__=='__main__':main()
