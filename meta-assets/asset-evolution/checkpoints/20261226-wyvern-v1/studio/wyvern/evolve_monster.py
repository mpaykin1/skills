"""Candidate generator derived from Tailfin MIT source. Full vertex detail and skinning.
Run Blender --background --python evolve_monster.py -- <profile> <output.glb>.
Morph profiles preserve the rig, weights, UVs; no gameplay/gait acceptance implied.
"""
import sys, math
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE.parent),str(HERE)]
import bpy
from mathutils import Vector
from _shared.skinning import Figure
from form import ADULT_SCALE,body
from legs import leg
from materials import finish
from saddle import tack
from skull import skull
from wings import rudder,wing
PROFILES={'reference':(0.,0.,0.,0.),'ironback':(.10,.07,-.06,.12),'needlewing':(-.065,-.06,.10,-.065)}
def smooth(a,b,v):
    u=max(0.,min(1.,(v-a)/(b-a)));return u*u*(3-2*u)
def transform(point,p):
    x,y,z=point;armor,tail,span,neck=p
    # local torso thickening, taper into neck and tail; limb attachment motion continuous
    torso=math.exp(-((y/4.0)**2))*math.exp(-((x/3.2)**2))
    wing=smooth(2.0,15.,abs(x))
    return Vector((x*(1+armor*torso+span*wing),y+tail*min(y+3,0)+neck*max(y-3,0),z*(1+armor*torso)))
def main():
    profile,out=sys.argv[sys.argv.index('--')+1:]
    p=PROFILES[profile]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    drake=Figure('Vesper-'+profile)
    drake.hide=drake.surface('Hide',.6)
    drake.scales=drake.surface('Osteoderms',.56,0,True)
    drake.horn=drake.surface('Horn',.51,0)
    drake.membrane=drake.surface('Sail',.58,0,True)
    drake.eye=drake.surface('Iris',.21,0,True)
    drake.wet=drake.surface('Cornea',.173)
    body(drake);skull(drake)
    for s in [-1,1]:wing(drake,s);leg(drake,s)
    rudder(drake)
    for s in drake.surfaces:s.points=[tuple(ADULT_SCALE*transform(v,p)) for v in s.points]
    for name,(pivot,parent) in list(drake.joints.items()):drake.joints[name]=(ADULT_SCALE*transform(pivot,p),parent)
    # Tack generated only to satisfy original material builder, omitted for unmounted monster.
    initial=list(drake.surfaces)
    tack(drake);finish(drake)
    drake.surfaces=initial
    rig=drake.build()
    # No decimation or bake changes at this stage. Preserve normal and roughness textures.
    kwargs=dict(filepath=str(Path(out).resolve()),export_format='GLB',export_apply=False,
                export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=7,
                export_draco_position_quantization=16,export_draco_normal_quantization=12,
                export_draco_texcoord_quantization=14,export_draco_color_quantization=8,
                export_image_format='AUTO',export_all_vertex_colors=False,export_vertex_color='ACTIVE')
    bpy.ops.export_scene.gltf(**kwargs)
    print('MONSTER',profile,len(rig.data.bones),sum(len(o.data.vertices) for o in bpy.context.scene.objects if o.type=='MESH'))
if __name__=='__main__':main()
