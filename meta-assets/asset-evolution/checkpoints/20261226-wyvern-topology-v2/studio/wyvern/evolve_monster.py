"""Candidate generator derived from Tailfin MIT source. Full vertex detail and skinning.
Run Blender --background --python evolve_monster.py -- <profile> <output.glb>.
Morph profiles preserve the rig, weights, UVs; no gameplay/gait acceptance implied.
"""
import sys, math, argparse, json, random
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE.parent),str(HERE)]
import bpy
from mathutils import Vector
from _shared.skinning import Figure
from form import ADULT_SCALE,body, trunk, core, spine_weights, horn, scute, PLATE, RIDGE, CHITIN, SAND
from legs import leg
from materials import finish
from saddle import tack
from skull import skull
from wings import rudder,wing
PROFILES={'reference':(0.,0.,0.,0.),'ironback':(.10,.07,-.06,.12),'needlewing':(-.065,-.06,.10,-.065),
          'crownback':(.18,-.10,-.16,.15),'reedclaw':(-.12,.19,.17,-.12)}
TOPOLOGIES={'crownback':(4,'crown'),'reedclaw':(2,'blade')}
def append_crest(drake, mode, seed):
    rng=random.Random(seed)
    if mode=='crown':
        # Paired osteoderm crowns, rooted into the back; leave limb attachment zones clear.
        for j,y0 in enumerate((7.2,6.2,5.1,4.1,-1.8,-2.9,-4.1,-5.3,-6.5,-7.7,-8.9)):
            for sign in (-1,1):
                y=y0+rng.uniform(-.09,.09); a=sign*(.46+rng.uniform(-.04,.04)); p=trunk(y,a)
                normal=Vector((math.sin(a),0,math.cos(a))); w=core(y)[1]; h=(.43+.54*w)*rng.uniform(.90,1.10)
                axis=Vector((sign*.50,-.44,.86)); b=spine_weights(y)
                scute(drake.scales,p-normal*.025,Vector((0,-.62*h,.06)),normal,.25*h,b,PLATE,tall=.45)
                horn(drake,[p-normal*.09*h,p+axis*.37*h,p+axis*.83*h+Vector((0,-.22*h,.15*h)),p+axis*1.35*h+Vector((0,-.46*h,.14*h))],[.28*h,.24*h,.12*h,.006],b,tip=RIDGE,root=CHITIN,steps=15,sides=13)
    elif mode=='blade':
        for j,y0 in enumerate((6.7,5.65,4.55,-2.2,-4.1,-6.0,-7.9,-9.8,-11.7,-13.2)):
            y=y0+rng.uniform(-.1,.1); p=trunk(y,0); h=(.38+core(y)[1]*.49)*rng.uniform(.9,1.1); b=spine_weights(y)
            # swept blade, dense fluted keratin surface, not a flat decal
            horn(drake,[p-Vector((0,0,.12*h)),p+Vector((.02,-.14,.58))*h,p+Vector((-.04,-.65,1.03))*h,p+Vector((.05,-1.31,1.28))*h],[.25*h,.21*h,.11*h,.005],b,ratio=.48,tip=SAND,root=CHITIN,steps=17,sides=13)

def smooth(a,b,v):
    u=max(0.,min(1.,(v-a)/(b-a)));return u*u*(3-2*u)
def transform(point,p):
    x,y,z=point;armor,tail,span,neck=p
    # local torso thickening, taper into neck and tail; limb attachment motion continuous
    torso=math.exp(-((y/4.0)**2))*math.exp(-((x/3.2)**2))
    wing=smooth(2.0,15.,abs(x))
    return Vector((x*(1+armor*torso+span*wing),y+tail*min(y+3,0)+neck*max(y-3,0),z*(1+armor*torso)))
def main():
    parser=argparse.ArgumentParser();parser.add_argument('profile',choices=PROFILES);parser.add_argument('out');parser.add_argument('--seed',type=int,default=125);parser.add_argument('--digits',type=int,choices=(2,3,4));parser.add_argument('--crest',choices=('crown','blade','none'));parser.add_argument('--no-draco',action='store_true');parser.add_argument('--save-blend');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]);profile,out=args.profile,args.out
    p=PROFILES[profile];digits,crest=TOPOLOGIES.get(profile,(None,'none'));digits=args.digits if args.digits is not None else digits;crest=args.crest or crest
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
    for s in [-1,1]:wing(drake,s);leg(drake,s,digits)
    rudder(drake)
    append_crest(drake,crest,args.seed)
    for s in drake.surfaces:s.points=[tuple(ADULT_SCALE*transform(v,p)) for v in s.points]
    for name,(pivot,parent) in list(drake.joints.items()):drake.joints[name]=(ADULT_SCALE*transform(pivot,p),parent)
    # Tack generated only to satisfy original material builder, omitted for unmounted monster.
    initial=list(drake.surfaces)
    tack(drake);finish(drake)
    drake.surfaces=initial
    rig=drake.build()
    # No decimation or bake changes at this stage. Preserve normal and roughness textures.
    kwargs=dict(filepath=str(Path(out).resolve()),export_format='GLB',export_apply=False,
                export_draco_mesh_compression_enable=not args.no_draco,export_draco_mesh_compression_level=7,
                export_draco_position_quantization=16,export_draco_normal_quantization=12,
                export_draco_texcoord_quantization=14,export_draco_color_quantization=8,
                export_image_format='AUTO',export_all_vertex_colors=False,export_vertex_color='ACTIVE')
    # Fail closed on invalid skinning, not only exporter success.
    for surf in drake.surfaces:
        if not surf.points:continue
        covered=set()
        for bone,groups in surf.groups.items():
            if bone not in drake.joints:raise ValueError('Unknown bone: '+bone)
            for indices in groups.values():covered.update(indices)
        if len(covered)!=len(surf.points):raise ValueError('Unweighted vertices: '+surf.name)
    if args.save_blend:bpy.ops.wm.save_as_mainfile(filepath=str(Path(args.save_blend).resolve()))
    bpy.ops.export_scene.gltf(**kwargs)
    print('MONSTER',json.dumps(dict(profile=profile,seed=args.seed,forward_digits=digits,crest=crest,bones=len(rig.data.bones),vertices=sum(len(o.data.vertices) for o in bpy.context.scene.objects if o.type=='MESH'))))
if __name__=='__main__':main()
