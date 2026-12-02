"""Original candidate balcony mesh plus separate genuine foliage volume slices. Y up, metres."""
from pathlib import Path
import json,math,random
import numpy as np
from PIL import Image
import trimesh
P=Path(__file__).parent; A=P/'assets'; A.mkdir(exist_ok=True)
parts=[]; scene=trimesh.Scene(); rng=random.Random(430)
# Closed bevelled profiles, constructed along actual length axes. Decorative railwork, ribs and brackets.
def beam(a,b,w,h,col,name,bevel=.18):
 a,b=np.array(a,float),np.array(b,float); direction=b-a; direction/=np.linalg.norm(direction); ref=np.array([0,0,1.]) if abs(direction[2])<.9 else np.array([0,1.,0]); u=np.cross(direction,ref);u/=np.linalg.norm(u);v=np.cross(direction,u); q=min(w,h)*bevel
 profile=[(-w/2+q,-h/2),(w/2-q,-h/2),(w/2,-h/2+q),(w/2,h/2-q),(w/2-q,h/2),(-w/2+q,h/2),(-w/2,h/2-q),(-w/2,-h/2+q)]
 vertices=np.array([p+u*x+v*y for p in (a,b) for x,y in profile]); faces=[]
 for i in range(1,7):faces.extend([(0,i+1,i),(8,8+i,8+i+1)])
 for i in range(8):j=(i+1)%8;faces.extend([(i,j,j+8),(i,j+8,i+8)])
 mesh=trimesh.Trimesh(vertices=vertices,faces=faces,process=False);mesh.fix_normals();mesh.visual.face_colors=np.tile([*col,255],(len(mesh.faces),1)); scene.add_geometry(mesh,node_name=name,geom_name=name)
 for i in range(8):j=(i+1)%8; shade=.65+.26*(i%4)/3;parts.append({'p':vertices[[i,j,j+8,i+8]].round(5).tolist(),'c':[round(x*shade) for x in col]})
 for k in (range(8),range(8,16)):parts.append({'p':vertices[list(k)].round(5).tolist(),'c':list(col)})
metal=(78,85,80);edge=(124,113,89);dark=(36,48,48);warm=(144,85,45)
# 2.9m balcony segment, sculpted double rail with diagonal decorative inset and riveted mounts
for z in (0,.66):
 for x in (-1.4,1.4):beam((x,.05,z),(x,1.18,z),.115,.115,metal,f'post-{x}-{z}')
 for y in (.13,.97,1.13):beam((-1.46,y,z),(1.46,y,z),.08,.08,edge if y==1.13 else metal,f'rail-{y}-{z}')
for i in range(11):
 x=-1.25+i*.25;beam((x,.18,.66),(x,.94,.66),.027,.047,metal,f'baluster-{i}')
 if i<10:
  beam((x,.26,.66),(x+.125,.43,.66),.019,.022,warm,f'filigree-a-{i}');beam((x+.125,.43,.66),(x+.25,.26,.66),.019,.022,warm,f'filigree-b-{i}')
for x in (-1.4,1.4):
 for y in (.16,1.13):beam((x,y,0),(x,y,.66),.065,.07,edge,f'side-{x}-{y}')
 beam((x,-.23,0),(x,-.02,.67),.12,.12,dark,f'bracket-{x}');beam((x,-.25,0),(x,.07,0),.15,.12,metal,f'mount-{x}')
# Deck ribs and floor, planter trough with actual wall thickness and lip. All independent from foliage volume.
for i in range(10):
 x=-1.35+i*.30;beam((x,-.055,0),(x,-.055,.70),.284,.10,(65+i%3*4,64+i%3*3,58),f'deck-{i}',.08)
for x in (-.94,.94):
 for z in (.33,.60):beam((x-.35,.24,z),(x+.35,.24,z),.08,.065,(100,66,43),f'trough-{x}-{z}')
 for xx in (x-.35,x+.35):beam((xx,.24,.30),(xx,.24,.63),.08,.06,(120,80,47),f'trough-end-{xx}')
 beam((x-.34,.16,.46),(x+.34,.16,.46),.25,.13,(70,48,36),f'trough-bottom-{x}')
scene.export(str(A/'balcony.glb'))
# One real three-dimensional foliage volume: each branch and tapered curved leaf occupies XYZ samples.
# Slices are horizontal x/z, bottom to top; no painted independent view.
N=56; D=36; H=64; pitch=.018;vol=np.zeros((H,D,N,4),np.uint8)
xs=(np.arange(N)-(N-1)/2)*pitch;zs=(np.arange(D)-(D-1)/2)*pitch;ys=np.arange(H)*pitch
Y,Z,X=np.meshgrid(ys,zs,xs,indexing='ij')
def paint(mask,col):vol[mask]=[*col,255]
def stem(points,r=.012):
 for a,b in zip(points,points[1:]):
  a=np.array(a);b=np.array(b);vx,vy,vz=b-a;dx=X-a[0];dy=Y-a[1];dz=Z-a[2];t=np.clip((dx*vx+dy*vy+dz*vz)/(vx*vx+vy*vy+vz*vz),0,1);paint((dx-t*vx)**2+(dy-t*vy)**2+(dz-t*vz)**2<=r*r,(73,73,34))
for j in range(23):
 ang=j*2.399963;rad=.16+rng.random()*.24;end=(math.cos(ang)*rad,.42+rng.random()*.60,math.sin(ang)*rad*.66);mid=(end[0]*.42,end[1]*.65,end[2]*.45);stem([(0,.04,0),mid,end],.014)
 for k in range(9):
  t=.28+.72*k/8;cx=end[0]*t;cy=end[1]*t;cz=end[2]*t;aa=ang+(-1)**k*(.65+rng.random());u=(X-cx)*math.cos(aa)+(Z-cz)*math.sin(aa);v=-(X-cx)*math.sin(aa)+(Z-cz)*math.cos(aa);ln=.12+rng.random()*.13;wd=.047+rng.random()*.028
  # pointed lanceolate leaf with curved midrib, thin physical thickness
  yy=Y-cy-.24*u+.70*u*u;mask=(u>=-.02)&(u<=ln)&(np.abs(v)<wd*np.sin(np.clip((u+.02)/(ln+.02),0,1)*math.pi))&(np.abs(yy)<.011+np.maximum(0,1-np.abs(v)/wd)*.010)
  shade=rng.randrange(0,30);paint(mask,(41+shade,75+shade,34+shade//3));paint(mask&(np.abs(v)<.009),(90+shade,115+shade,45))
# atlas layout 8 x 8, transparent, non-overlapping
atlas=Image.new('RGBA',(N*8,D*8));nonempty=0
for i in range(H):
 im=Image.fromarray(vol[i]);atlas.paste(im,((i%8)*N,(i//8)*D));nonempty+=int(np.any(vol[i,:,:,3]))
atlas.save(A/'balcony-foliage.png',optimize=True)
(A/'balcony-geometry.json').write_text(json.dumps({'polygons':parts,'foliage':{'width':N,'depth':D,'layers':H,'pitch':pitch,'columns':8,'nonempty':nonempty,'pivot':[0,0,0]},'dimensions_m':[2.92,1.41,.77]},separators=(',',':')))
print('parts',len(scene.geometry),'triangles',sum(len(m.faces) for m in scene.geometry.values()),'slice layers',nonempty,'voxels',np.count_nonzero(vol[...,3]))
