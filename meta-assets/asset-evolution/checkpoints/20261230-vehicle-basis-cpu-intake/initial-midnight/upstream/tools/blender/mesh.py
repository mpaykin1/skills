"""Blender mesh construction in game coordinates. Y is up. The nose of a car points down -Z."""
from math import cos,sin,pi,sqrt,atan2
from mathutils import Vector, Euler
from collections import namedtuple
import bpy
tau = pi*2
Mat = namedtuple("Mat","rgb rough metal kind emit")
def mat(hexcode, rough=.64, metal=0., kind=0, emit=0.):
    if isinstance(hexcode,str):hexcode=int(hexcode.lstrip('#'),16)
    return Mat(hexcode,rough,metal,kind,emit)
def color(c):
    return tuple((c>>i)&255 for i in (16,8,0))
def lerp(a,b,t):return a+(b-a)*t
def blend(a,b,t):return tuple(lerp(x,y,t) for x,y in zip(a,b))
def clamp(v,lo=0,hi=1):return min(hi,max(lo,v))
def remap(x,a,b):return clamp((x-a)/(b-a))
def smooth(t):return t*t*(3-2*t)
def unit(v):return Vector(v).normalized()
def basis(direction):
    n=unit(direction)
    a=unit(n.cross(Vector((0,1,0)) if abs(n.y)<.92 else Vector((0,0,1))))
    return n,a,n.cross(a)
def to_blender(v):return (v[0],-v[2],v[1])
def from_blender(v):return (v[0],v[2],-v[1])

def material(m):
    key=f'{m.kind:02d} {m.rgb:06x} {round(m.rough*255)} {round(m.metal*255)} {round(m.emit*50)}'
    if key in bpy.data.materials:return bpy.data.materials[key]
    b=bpy.data.materials.new(key)
    b.diffuse_color=tuple((c/255)**2.2 for c in color(m.rgb))+(1,)
    b.roughness=m.rough
    b.metallic=m.metal
    b['surface']=m.kind
    b['radiance']=m.emit
    return b

class Model:
    def __init__(self):
        self.v=[];self.f=[];self.s=[];self.m=[];self.uv=[]
    def vert(self,p):
        self.v.append(tuple(p))
        return len(self.v)-1
    def face(self,indices,m,normal=None,smooth=False,uv=None):
        indices=list(indices)
        if uv is None:uv=[(0.,0.)]*len(indices)
        if normal is not None:
            pts=[Vector(self.v[i]) for i in indices[:3]]
            if (pts[1]-pts[0]).cross(pts[2]-pts[0]).dot(Vector(normal))<0:
                indices.reverse();uv=uv[::-1]
        self.f.append(indices);self.s.append(smooth);self.m.append(m);self.uv.append(uv)
    def panel(self,points,m,n=None,uv=None):
        self.face([self.vert(p) for p in points],m,n,False,uv)
    def patch(self,rows,m,normal=None,smooth=True,uv=None,wrap=False):
        grid=[[self.vert(p) for p in row] for row in rows]
        for i in range(len(rows)-1):
            for j in range(len(rows[0])-(0 if wrap else 1)):
                k=(j+1)%len(rows[0])
                self.face([grid[i][j],grid[i][k],grid[i+1][k],grid[i+1][j]],
                    m(i,j) if callable(m) else m,normal(i,j) if callable(normal) else normal,smooth,
                    [uv[i][j],uv[i][k],uv[i+1][k],uv[i+1][j]] if uv is not None else None)
    def box(self,center,size,m,rot=None,bevel=0):
        c=Vector(center)
        a,b,d=[v*.5 for v in size]
        rotation=Euler(rot).to_matrix() if rot else None
        def pos(x,y,z):
            p=Vector((x,y,z))
            return tuple(c+(rotation@p if rotation else p))
        if bevel:
            r=min(bevel,a*.93,b*.93,d*.93)
            # Separate rings keep the highlight narrow on the long, flat panels.
            rings=[]
            for y,red in ((-b,r),(-b+r*.26,r*.28),(-b+r,0),(b-r,0),(b-r*.26,r*.28),(b,r)):
                ring=[]
                for sx,sz in ((1,-1),(1,1),(-1,1),(-1,-1)):
                    u,v=a-r,d-r
                    o=max(.00008,r-red)
                    for i in range(3):
                        t=i*pi/4 if sx*sz<0 else pi/2-i*pi/4
                        ring.append(pos(sx*(u+o*sin(t)),y,sz*(v+o*cos(t))))
                rings.append(ring)
            self.patch(rings[::-1],m,wrap=True)
            self.panel(rings[0],m,rotation@Vector((0,-1,0)) if rotation else (0,-1,0))
            self.panel(rings[-1],m,rotation@Vector((0,1,0)) if rotation else (0,1,0))
            return
        idx=[self.vert(pos(x,y,z)) for x in (-a,a) for y in (-b,b) for z in (-d,d)]
        for f in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
            pane=None
            if m.kind==16 and not rot and b>.318:
                # Give each pane an independent room. The integral part of
                # U selects furnishings, the fraction positions the glass.
                right=1 if f[0]==0 and f[1]==1 else -1 if f[0]==4 else -4 if f[0]==0 and f[1]==2 else 4 if f[0]==1 else 0
                width=d if abs(right)==1 else a
                if right!=0 and width>.267:
                    seed=4+(idx[0]*47)%199
                    panes=max(1,round(width*.911))
                    pane=[(seed+(.999*panes if bool(k&abs(right))==(right>0) else .001),
                           .999 if k&2 else .001) for k in f]
            self.face([idx[k] for k in f],m,uv=pane)
    def profile(self,center,axis,steps,m,n=24,caps=False):
        o=Vector(center)
        v,x,y=basis(axis)
        dirs=[x*cos(i*tau/n)+y*sin(i*tau/n) for i in range(n)]
        rows=[[o+v*s+t*r for t in dirs] for s,r in steps]
        self.patch(rows,m,wrap=True)
        if caps:
            self.panel(rows[0],m(0,0) if callable(m) else m,-v)
            self.panel(rows[-1],m(len(steps)-2,0) if callable(m) else m,v)
    def rod(self,a,b,r,m,n=8,r2=None,caps=True):
        v=Vector(b)-Vector(a)
        if v.length<1e-6:return
        self.profile(a,v,[(0,r),(v.length,r if r2 is None else r2)],m,n,caps)
    def pipe(self,points,r,m,n=6):
        # Transport the cross section along the tangent to keep bends continuous.
        pts=[Vector(p) for p in points]
        rows=[];x=None
        for i,p in enumerate(pts):
            v=(pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
            if x is None or abs(x.dot(v))>.96:_,x,y=basis(v)
            else:
                y=v.cross(x).normalized()
                x=y.cross(v)
            rows.append([p+r*(x*cos(j*tau/n)+y*sin(j*tau/n)) for j in range(n)])
        self.patch(rows,m,wrap=True)
    def oval(self,center,radii,m,n=12,lat=7,rot=None):
        c=Vector(center);a,b,d=radii
        def at(t,u):
            p=Vector((a*cos(t)*cos(u),b*sin(t),d*cos(t)*sin(u)))
            return c+(Euler(rot).to_matrix()@p if rot else p)
        self.patch([[at((i/lat-.5)*(pi-.002),-tau*j/n) for j in range(n)] for i in range(lat+1)],m,wrap=True)
    def label(self,points,tile,normal=None,glow=0.,tint=0xffffff,wide=1,tall=1):
        u=(tile%8)/8;v=(tile//8)/16
        self.panel(points,mat(tint,.44,.08,14,glow),normal,
            [(u+.0007,v+.0007),(u+wide*.125-.0007,v+.0007),(u+wide*.125-.0007,v+tall*.0625-.0007),(u+.0007,v+tall*.0625-.0007)])
    def build(self,name,offset=(0,0,0),collection=None):
        # At a seam, welding adjacent sheets can collapse one end of a
        # quad into a single vertex. Preserve the surviving UV corners.
        if getattr(self,'welded',False):
            faces=[];uvs=[];shades=[];materials=[]
            for face,uv,shade,m in zip(self.f,self.uv,self.s,self.m):
                if len(set(face))!=len(face):
                    selection=list(dict.fromkeys(face))
                    if len(selection)<3:continue
                    uv=[uv[face.index(v)] for v in selection]
                    face=selection
                faces.append(face);uvs.append(uv);shades.append(shade);materials.append(m)
            self.f,self.uv,self.s,self.m=faces,uvs,shades,materials
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([to_blender(p) for p in self.v],[],self.f)
        slots=list(dict.fromkeys(self.m))
        for m in slots:mesh.materials.append(material(m))
        indexes={m:i for i,m in enumerate(slots)}
        mesh.polygons.foreach_set('material_index',[indexes[m] for m in self.m])
        mesh.polygons.foreach_set('use_smooth',self.s)
        uv=mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv',[v for face in self.uv for u in face for v in (u[0],1-u[1])])
        mesh.update()
        if mesh.validate(verbose=False):
            print('Repaired overlapping faces in',name)
            mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        (collection or bpy.context.collection).objects.link(obj)
        obj.location=to_blender(offset)
        return obj,slots
