# Blender 5.x background: create a reusable articulated horse from actual Dust3D meshes.
import bpy, math, json, base64, struct, pathlib, sys
from mathutils import Vector, Matrix, Euler
from math import sin,cos,pi,sqrt,hypot
P=pathlib.Path(sys.argv[sys.argv.index("--")+1]).resolve()
src=json.loads((P/"meshes.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
# Browser coordinates x,up,forward -> Blender x,-forward,up.
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def clamp(x,a,b):return max(a,min(b,x))
def mix(a,b,t):return a+(b-a)*t
def pose(t,jump=False):
    phase=(t*7.1/3.75)%1; u=clamp(t/1.06,0,1)
    fade=sin(pi*u) if jump else 0
    lift=4.905*t*(1.06-t) if jump else 0
    pitch=-.589*cos(pi*u)*sin(pi*u) if jump else .045*sin(phase*2*pi)
    root=1.34+lift+(0 if jump else .045*sin(phase*4*pi))
    out={}
    def pos(x,y,z):return Vector((x,root+y*cos(pitch)-z*sin(pitch),y*sin(pitch)+z*cos(pitch)))
    def put(name,key,p,s,rx=0,rz=0):
        out[name]=(key,Matrix.Translation(p)@Euler((rx,0,rz),'XYZ').to_matrix().to_4x4()@Matrix.Diagonal((*s,1)))
    def seg(name,key,A,B,wx,wz):
        yy=(A-B).normalized();ref=Vector((0,0,1) if abs(yy.x)>.9 else (1,0,0));zz=ref.cross(yy).normalized();xx=yy.cross(zz); L=(A-B).length
        m=Matrix((xx*wx,yy*L*.55,zz*wz)).transposed().to_4x4();m.translation=(A+B)*.5
        out[name]=(key,m)
    put("body","body",pos(0,0,0),(.43,.46,.94),pitch)
    put("neck","neck",pos(0,.43,.64),(.30,.63,.37),pitch+.07*sin(phase*2*pi)*(1-fade))
    put("head","head",pos(0,.87,.98),(.23,.31,.48),pitch-.09+fade*.10)
    for side in [-1,1]:
        put("ear"+str(side),"ear",pos(side*.125,1.14,.84),(.06,.17,.065),pitch-.1,side*.13)
    for k in range(6):
        put("mane"+str(k),"hair",pos(0,.86-k*.105,.73-k*.065),(.105,.20,.135),pitch+.5+.10*sin(t*7+k*.6),.05)
    A=pos(0,.12,-.79); B=pos(.05*sin(t*5+.5),-.15,-1.13); D=pos(.07*sin(t*5),-.42,-1.38)
    seg("tail1","hair",A,B,.13,.12);seg("tail2","hair",B,D,.11,.095)
    for fore in [True,False]:
      for side in [-1,1]:
        prefix=("fore" if fore else "hind")+("L" if side<0 else "R")
        lz=.61 if fore else -.65; A=pos(side*(.285 if fore else .30),-.20 if fore else -.16,lz)
        q=(phase+(0 if fore else .51)+(.11 if side==1 else 0))%1
        if q<.37: off=mix(.69,-.69,q/.37);fy=.10
        else:
            v=(q-.37)/.63;off=mix(-.69,.69,v*v*(3-2*v));fy=.10+.43*sin(pi*v)
        B=Vector((A.x,fy,lz+off))
        if jump:
            f=pos(side*.28,mix(-1.24,-.54,fade),lz+(-.18 if fore else .31)*fade)
            B=Vector((f.x,max(fy+lift*.4,f.y),f.z))
            if u<.12 or u>.88:B.y=mix(fy,B.y,clamp(min(u,1-u)/.12,0,1))
        dy=B.y-A.y;dz=B.z-A.z;d=max(.001,hypot(dy,dz)); reach=clamp(d,.07,1.234)
        if d>reach: B.y=A.y+dy*reach/d;B.z=A.z+dz*reach/d;dy=B.y-A.y;dz=B.z-A.z
        uy=dy/reach;uz=dz/reach;along=reach*.5;bend=sqrt(max(0,.62*.62-along*along))*(-1 if fore else 1)
        K=Vector((A.x,A.y+uy*along-uz*bend,A.z+uz*along+uy*bend))
        seg(prefix+"Upper","frontUpper" if fore else "hindUpper",A,K,.13 if fore else .19,.13 if fore else .18)
        seg(prefix+"Shin","shin",K,B,.068,.075)
        put(prefix+"Hoof","hoof",Vector((B.x,B.y-.015,B.z+.035)),(.105,.10,.145),pitch*.5 if jump else 0)
    return out
def decode(key):
    o=src[key]; b=base64.b64decode(o["v"]);raw=struct.unpack("<"+"h"*(len(b)//2),b)
    v=[Vector((raw[k]/32760,raw[k+1]/32760,-raw[k+2]/32760)) for k in range(0,len(raw),3)]
    b=base64.b64decode(o["i"]);a=struct.unpack("<"+"H"*(len(b)//2),b)
    f=[(a[k],a[k+2],a[k+1]) for k in range(0,len(a),3)]
    return v,f
rest=pose(0); arm=bpy.data.armatures.new("Dust3D Horse Skeleton"); rig=bpy.data.objects.new("Dust3D Horse",arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode="EDIT")
root=arm.edit_bones.new("root");root.head=(0,0,0);root.tail=(0,0,.2);root.use_deform=False
for n,(k,m) in rest.items():
    b=arm.edit_bones.new(n);b.head=C@m.translation;b.tail=b.head+Vector((0,.15,0));b.parent=root;b.use_connect=False
bpy.ops.object.mode_set(mode="OBJECT")
vs=[];fs=[];ranges={};mats=[]
def mat(name,color):
    a=bpy.data.materials.new(name);a.diffuse_color=(*color,1);return a
coat=mat("Bay coat",(.42,.19,.075));hair=mat("Dark mane",(.065,.035,.022));hoof=mat("Hoof",(.045,.034,.027))
for n,(key,m) in rest.items():
    v,f=decode(key);start=len(vs);vs.extend([C@m@p for p in v]);fs.extend([tuple(start+i for i in a) for a in f]);ranges[n]=range(start,len(vs));mats.extend([1 if key=="hair" else 2 if key=="hoof" else 0]*len(f))
mesh=bpy.data.meshes.new("Original Dust3D geometry");mesh.from_pydata(vs,[],fs);mesh.update()
obj=bpy.data.objects.new("Horse skin - Dust3D source",mesh);bpy.context.collection.objects.link(obj)
for a in [coat,hair,hoof]:mesh.materials.append(a)
for p,i in zip(mesh.polygons,mats):p.material_index=i;p.use_smooth=True
for n,r in ranges.items():obj.vertex_groups.new(name=n).add(list(r),1,"REPLACE")
mod=obj.modifiers.new("Horse armature","ARMATURE");mod.object=rig;obj.parent=rig
bpy.context.scene.render.fps=60
rig.animation_data_create()
# Each bone's matrix follows exactly the articulated part transform; no geometry regeneration.
for name,duration,jump in [("Gallop",3.75/7.1,False),("Jump",1.06,True)]:
    act=bpy.data.actions.new(name);rig.animation_data.action=act
    frames=round(duration*60)
    for f in range(frames+1):
        t=f/frames*duration; bpy.context.scene.frame_set(f)
        data=pose(t,jump)
        for n,(key,m) in data.items():
            pb=rig.pose.bones[n]; target=C@m@rest[n][1].inverted()@C.inverted()@pb.bone.matrix_local
            pb.matrix=target
            pb.rotation_mode="QUATERNION"
            for prop in ["location","rotation_quaternion","scale"]:pb.keyframe_insert(data_path=prop,frame=f,group=n)
    slot=rig.animation_data.action_slot
    rig.animation_data.action=None
    tr=rig.animation_data.nla_tracks.new();tr.name=name;st=tr.strips.new(name,0,act);st.action_slot=slot;tr.mute=True
for tr in rig.animation_data.nla_tracks:tr.mute=False
bpy.context.scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(P/"horse-rig.blend"))
bpy.ops.export_scene.gltf(filepath=str(P/"horse-rig.glb"),export_format="GLB",export_animations=True,export_animation_mode="NLA_TRACKS")
b=(P/"horse-rig.glb").read_bytes();n,typ=struct.unpack_from("<II",b,12);g=json.loads(b[20:20+n])
print("RIG",len(arm.bones),"SKINS",len(g.get("skins",[])),"CLIPS",[(a.get("name"),len(a["channels"])) for a in g.get("animations",[])],flush=True)
assert g.get("skins") and len(g.get("animations",[]))>=2
