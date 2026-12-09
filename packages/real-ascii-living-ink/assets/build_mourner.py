import bpy, math, random, json, struct, base64
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
out=Path(__file__).parent
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(2918)
def cat(a,b,c,d,t):return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
def profile(points,u):
 x=u*(len(points)-1);i=min(len(points)-2,int(x));t=x-i
 return [cat(points[max(0,i-1)][j],points[i][j],points[i+1][j],points[min(len(points)-1,i+2)][j],t) for j in range(len(points[0]))]
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);return m
fabric=material('Charcoal woven silk',(.023,.022,.021));hoodmat=material('Black hood',(.012,.012,.012));skin=material('Shadowed skin',(.038,.036,.034))
records=[]
def mesh(name,v,faces,mat,kind):
 # author Z-up Blender mesh, then export world-space Y-up for Three.js.
 verts=[(x,-z,y) for x,y,z in v]
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);me.materials.append(mat)
 for f in me.polygons:f.use_smooth=True
 me.calc_loop_triangles()
 pos=[];nor=[];idx=[]
 for vert in me.vertices:
  x,z,y=vert.co;pos.extend((x,y,-z))
  x,z,y=vert.normal;nor.extend((x,y,-z))
 for tri in me.loop_triangles:idx.extend(tri.vertices)
 def enc(fmt,arr):return base64.b64encode(struct.pack('<'+fmt*len(arr),*arr)).decode()
 records.append(dict(name=name,kind=kind,positions=enc('f',pos),normals=enc('f',nor),indices=enc('H',idx),vertices=len(v),triangles=len(idx)//3))
 return ob
def loft(name,points,mat,kind,levels=90,sides=96,fold=0.0,cap=True):
 v=[];f=[]
 for i in range(levels+1):
  t=i/levels;y,x,z,rx,rz=profile(points,t)
  for j in range(sides):
   a=j/sides*2*pi
   ripple=fold*(.25+.75*(1-t)**1.7)*(sin(11*a+y*3.1)+.44*sin(21*a-y*4.8)+.23*sin(37*a+y*6.2))
   asym=1+.055*sin(a*3+y*1.4)+.024*cos(a*7-y*4)
   dy=(1-t)**9*.035*(1+sin(a*3+.8))
   v.append((x+cos(a)*(rx*asym+ripple),y+dy,z+sin(a)*(rz*asym+ripple*.66)))
 for i in range(levels):
  for j in range(sides):
   a=i*sides+j;b=i*sides+(j+1)%sides;f.append((a,a+sides,b+sides,b))
 if cap:f.extend([tuple(range(sides-1,-1,-1)),tuple(levels*sides+j for j in range(sides))])
 return mesh(name,v,f,mat,kind)
# Long tailored robe: hem -> calves -> hips -> waist -> shoulders -> collar.
loft('Full-length torn woven robe',[(.025,-.16,.025,.77,.39),(.14,-.10,.01,.58,.32),(.42,-.05,0,.42,.26),(.78,-.01,0,.31,.19),(1.02,0,0,.255,.17),(1.25,.02,0,.213,.15),(1.47,.03,0,.27,.19),(1.65,.035,0,.317,.205),(1.75,.02,-.01,.218,.16),(1.82,.01,-.01,.12,.105)],fabric,0,100,112,.035)
# Hood has continuous sculpted, irregular oval profile around head, back-facing.
loft('Sculpted hood and covered head',[(1.64,.02,.008,.19,.15),(1.76,.025,.005,.155,.133),(1.89,.029,.01,.155,.154),(2.08,.025,.012,.161,.168),(2.23,.015,.018,.138,.145),(2.32,.005,.025,.070,.076),(2.365,.0,.026,.012,.015)],hoodmat,1,56,88,.009)
loft('Draped folded cowl',[(1.60,.02,0,.29,.21),(1.66,.02,0,.302,.225),(1.73,.02,0,.24,.18),(1.80,.02,0,.15,.14)],fabric,0,30,88,.018)
def tube(name,pts,radii,mat,kind,sides=28,steps=46,fold=.0):
 v=[];f=[]
 for j in range(steps+1):
  t=j/steps; p=Vector(profile(pts,t));a=Vector(profile(pts,max(0,t-.008)));b=Vector(profile(pts,min(1,t+.008)));axis=(b-a).normalized()
  n=axis.cross(Vector((0,0,1))).normalized();q=axis.cross(n)
  k=t*(len(radii)-1);i=min(len(radii)-2,int(k));r=radii[i]*(1-(k-i))+radii[i+1]*(k-i)
  for i in range(sides):
   ang=2*pi*i/sides;rr=r+fold*(sin(ang*8+t*12)+.4*sin(ang*15-t*7))
   v.append(tuple(p+n*cos(ang)*rr+q*sin(ang)*rr*.83))
 for j in range(steps):
  for i in range(sides):
   a=j*sides+i;b=j*sides+(i+1)%sides;f.append((a,b,b+sides,a+sides))
 f.extend([tuple(reversed(range(sides))),tuple(steps*sides+i for i in range(sides))])
 return mesh(name,v,f,mat,kind)
for side in [-1,1]:
 tube('Left sleeve' if side<0 else 'Right sleeve',[(side*.225,1.62,0),(side*.31,1.53,.015),(side*.36,1.33,.025),(side*.39,1.14,.015),(side*.405,1.00,.01),(side*.42,.86,.015)],[.114,.109,.086,.070,.067,.052],fabric,2 if side<0 else 3,40,60,.010)
 tube('Covered hand',[(side*.42,.91,.012),(side*.425,.85,.009),(side*.425,.79,.004),(side*.412,.76,.0)],[.046,.050,.039,.012],skin,2 if side<0 else 3,24,26)
 # fingers, mostly inside robe silhouette
 for k in range(4):
  x=side*(.401+k*.013);y=.815-.008*abs(k-1.5)
  tube('Hand finger',[(x,y,.01),(x+side*.008,y-.044,.018),(x-side*.004,y-.078+.008*abs(k-1.5),.013)],[.011,.009,.004],skin,2 if side<0 else 3,10,14)
# Separate trailing panels in the same woven garment, irregular lengths and pleats.
for k in range(5):
 v=[];faces=[];n=46;m=18;angle=-.6+k*.44
 for j in range(n+1):
  t=j/n
  for i in range(m+1):
   u=i/m-.5;yy=1.40-(1.34+.035*sin(k))*t
   xx=.23*cos(angle)+u*(.12+.32*t)-(.20+.08*k)*t*t
   zz=.19*sin(angle)+.14*t+.045*sin(u*18+t*5)+.035*sin(t*9+k)
   v.append((xx,yy,zz))
 for j in range(n):
  for i in range(m):
   a=j*(m+1)+i;faces.append((a,a+1,a+m+2,a+m+1))
 mesh('Loose layered cloth panel %d'%k,v,faces,fabric,0)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'mourner.blend'))
(out/'mourner.mesh.json').write_text(json.dumps({'authoring':'Blender '+bpy.app.version_string,'parts':records},separators=(',',':')),encoding='utf-8')
print('MOURNER',sum(x['vertices'] for x in records),sum(x['triangles'] for x in records),len(records))
