"""Render authorized source and the candidate at fixed orthographic poses, plus negative control."""
import bpy, sys, json
from pathlib import Path
from mathutils import Vector
from hashlib import sha256
src, cand, output = map(Path, sys.argv[sys.argv.index('--')+1:])
output.mkdir(exist_ok=True,parents=True)
source_pin=sha256(src.read_bytes()).hexdigest(); candidate_pin=sha256(cand.read_bytes()).hexdigest()
def load(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(file.resolve()))
    objects = [x for x in bpy.context.scene.objects if x.type == "MESH"]
    assert objects
    return objects
def bounds(objects):
    pts = [o.matrix_world @ Vector(v) for o in objects for v in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    return lo,hi
def addlight(loc,energy,color,size,center):
    d=bpy.data.lights.new("area","AREA"); d.energy=energy; d.color=color; d.shape="DISK"; d.size=size
    o=bpy.data.objects.new("area",d); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
original=load(src); lo,hi=bounds(original); center=(lo+hi)*.5
camposes={
 'front': (Vector((0,-8,0)),4.4,384,768),
 'back': (Vector((0,8,0)),4.4,384,768),
 'right': (Vector((8,0,0)),4.4,384,768),
 'left': (Vector((-8,0,0)),4.4,384,768),
 'top': (Vector((0,.0001,8)),1.35,512,512),
 'bottom': (Vector((0,.0001,-8)),1.35,512,512),
}
for label,file in [('reference',src),('candidate',cand)]:
    objects=load(file)
    if label=='negative':
        assert len(objects)==1
        objects[0].scale.x*=1.18
        bpy.context.view_layer.update()
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=32
    s.cycles.seed=193; s.cycles.use_denoising=False
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'
    s.render.resolution_percentage=100
    s.view_settings.view_transform='AgX'
    s.world=bpy.data.worlds.new('World'); s.world.use_nodes=True
    s.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.12,.14,.18,1)
    s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.5
    s.render.film_transparent=False
    addlight(center+Vector((-3,-4,3)),420,(1,.71,.46),3,center)
    addlight(center+Vector((2,3,4)),550,(.52,.7,1),2.4,center)
    addlight(center+Vector((4,-.3,0)),180,(1,.94,.85),3,center)
    for view,(offset,scale,w,h) in camposes.items():
        d=bpy.data.cameras.new(view); o=bpy.data.objects.new(view,d); s.collection.objects.link(o)
        d.type='ORTHO'; d.ortho_scale=scale; o.location=center+offset
        o.rotation_euler=(-offset).to_track_quat('-Z','Y').to_euler();s.camera=o
        s.render.resolution_x=w; s.render.resolution_y=h
        s.render.filepath=str((output/f'{label}-{view}.png').resolve())
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(o,do_unlink=True)
        bpy.data.cameras.remove(d)
    print('RENDERED',label)
assert sha256(src.read_bytes()).hexdigest()==source_pin and sha256(cand.read_bytes()).hexdigest()==candidate_pin
(output/'camera.json').write_text(json.dumps({'camera':{k:[list(o),a,w,h] for k,(o,a,w,h) in camposes.items()},'center':list(center),'source_sha256':sha256(src.read_bytes()).hexdigest(),'candidate_sha256':sha256(cand.read_bytes()).hexdigest(),'engine':'Cycles CPU; AgX; fixed lights; 32 samples, seed 193, no denoiser'},indent=2))
