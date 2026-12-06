import bpy, math, random, os, base64
from mathutils import Vector
from math import sin,cos,pi
from pathlib import Path
out=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(830)
def material(name,c):
    m=bpy.data.materials.new(name);m.diffuse_color=(c,c,c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(c,c,c,1);p.inputs['Roughness'].default_value=.92
    return m
stone=material('Weathered limestone',.29)
ridge=material('Pale carved ridges',.48)
dark=material('Ancient basalt',.16)
def sweep(name,pts,radii,mat,sides=9,rough=.12):
    vs=[];fs=[]
    for j,(pt,r) in enumerate(zip(pts,radii)):
        p=Vector(pt);t=(Vector(pts[min(j+1,len(pts)-1)])-Vector(pts[max(0,j-1)])).normalized()
        a=t.cross(Vector((0,1,0))).normalized()
        if a.length<.01:a=t.cross(Vector((1,0,0))).normalized()
        b=t.cross(a)
        for i in range(sides):
            q=2*pi*i/sides
            rr=r*(1+rough*sin(3*q+j*.43)+rough*.5*(rng.random()-.5))
            vs.append(p+rr*(cos(q)*a+sin(q)*b))
    for j in range(len(pts)-1):
        for i in range(sides):
            a=j*sides+i;b=j*sides+(i+1)%sides
            fs.append((a,b,b+sides,a+sides))
    fs.extend([tuple(reversed(range(sides))),tuple((len(pts)-1)*sides+i for i in range(sides))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat)
    for f in mesh.polygons:f.use_smooth=True
    return ob
# Broken Gothic shrine: fluted tapered columns, double carved ribs, eroded stone.
for side in (-1,1):
    x=side*1.0
    sweep('Eroded pedestal',[(x,0,.01),(x,0,.12),(x,0,.23),(x,0,.32)],[.38,.43,.34,.26],dark,9,.2)
    sweep('Carved pillar',[(x,0,.25),(x+side*.04,0,.55),(x+side*.025,0,1.1),(x,0,1.55),(x,0,1.85)],[.25,.20,.17,.20,.26],stone,12)
    for k in range(5):
        a=2*pi*k/5
        pts=[(x+(.195+.025*cos(j*.35))*cos(a),(.195+.025*cos(j*.35))*sin(a),.38+j*.095) for j in range(15)]
        sweep('Twisted vertical carving',pts,[.038]*len(pts),ridge,5,.05)
    for z,r in [(1.71,.27),(1.84,.29),(.31,.29)]:
        sweep('Carved collar',[(x,0,z-.035),(x,0,z),(x,0,z+.055)],[r*.88,r,r*.83],ridge,10)
    for layer in range(2):
        pts=[]
        for j in range(17):
            t=j/16
            pts.append((side*(1.0*(1-t)**.82+layer*.14*sin(pi*t)),layer*.19-.08,1.84+1.42*t+.22*sin(pi*t)))
        sweep('Ogive stone rib',pts,[.205*(1-.46*j/16) if layer==0 else .068 for j in range(17)],stone if layer==0 else ridge,10 if layer==0 else 6,.10)
    for j in range(4):
        z=.43+j*.27
        sweep('Broken side buttress',[(x+side*.39,0,z-.25),(x+side*.30,0,z),(x+side*.21,0,z+.19)],[.10,.12,.04],dark,6)
# A finial and fragments at base
sweep('Crown finial',[(0,0,3.18),(0,0,3.29),(0,0,3.45),(0,0,3.58)],[.16,.20,.11,.01],ridge,8)
for j in range(13):
    x=rng.uniform(-1.8,1.8);y=rng.uniform(-.6,.7);r=rng.uniform(.07,.22)
    sweep('Weathered rubble',[(x,y,0),(x+r*.25,y,r*.48),(x-r*.12,y,r*.84)],[r*.74,r,r*.32],dark,6,.28)
# Merge by material, retain 3 draw calls, export original geometry via Blender glTF.
for mat in [stone,ridge,dark]:
    objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials[0]==mat]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join()
    ob=bpy.context.object;ob.name=mat.name
bpy.ops.wm.save_as_mainfile(filepath=str(out/'shrine.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'shrine.glb'),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT')
(out/'shrine.b64').write_text(base64.b64encode((out/'shrine.glb').read_bytes()).decode('ascii'),encoding='ascii')
print('SHRINE_READY',bpy.app.version_string,(out/'shrine.glb').stat().st_size, sum(len(o.data.vertices) for o in bpy.context.scene.objects if o.type=='MESH'))
