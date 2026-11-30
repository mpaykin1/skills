"""Transfer three explicitly mapped, plain area lights from a LumiFlow-authored .blend.
Run in Blender on a copy of directed.blend. No UI operators or addon code required here.
"""
import argparse, json, math, sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

ROLES = ('Key','Fill','Rim')
def signature(o):
    if o is None or o.type != 'MESH': raise ValueError('Exact focus mesh required')
    pts = [o.matrix_world @ Vector(p) for p in o.bound_box]
    return [v for row in o.matrix_world for v in row] + [fn(p[i] for p in pts) for fn in (min,max) for i in range(3)]

def main():
    p=argparse.ArgumentParser();p.add_argument('--rig',type=Path,required=True);p.add_argument('--roles',required=True);p.add_argument('--focus',required=True);p.add_argument('--out',type=Path,required=True)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:]); out=a.out.resolve(); src=a.rig.resolve(strict=True)
    original=Path(bpy.data.filepath).resolve(strict=True)
    if out.exists() or src==original: raise ValueError('Use a separate LumiFlow scene and new output')
    mapping=json.loads(a.roles)
    if set(mapping)!=set(ROLES) or len(set(mapping.values()))!=3: raise ValueError('Map three distinct Key, Fill, Rim lights')
    s=bpy.context.scene; sig=signature(s.objects.get(a.focus)); frame=s.frame_current
    bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False)
    s=bpy.context.scene;s.frame_set(frame)
    other=signature(s.objects.get(a.focus))
    if not all(math.isclose(x,y,rel_tol=1e-5,abs_tol=1e-5) for x,y in zip(sig,other)):
        raise ValueError('LumiFlow rig must use the same focus transform and bounds')
    payload={}
    for role,name in mapping.items():
        o=s.objects.get(name)
        if not o or o.type!='LIGHT' or o.data.type!='AREA':raise ValueError('Only explicit AREA lights supported: '+name)
        d=o.data
        link=getattr(o,'light_linking',None)
        if o.parent or o.constraints or o.animation_data or d.animation_data or d.use_nodes or o.hide_render or (link and (link.receiver_collection or link.blocker_collection)):
            raise ValueError('Unsupported animated, parented, linked, node-based or hidden light: '+name)
        if any(abs(x-1)>1e-4 for x in o.matrix_world.to_scale()):raise ValueError('Apply light scale first: '+name)
        fields={'energy':float(d.energy),'color':list(d.color),'shape':d.shape,'size':float(d.size),'size_y':float(d.size_y),'spread':float(d.spread),'matrix':[list(r) for r in o.matrix_world]}
        for k in ('diffuse_factor','specular_factor','volume_factor','transmission_factor','use_shadow','use_temperature','temperature','normalize'):
            if hasattr(d,k):fields[k]=getattr(d,k)
        if not math.isfinite(fields['energy']) or fields['energy']<=0 or fields['size']<=0 or fields['size_y']<=0:raise ValueError('Invalid light energy/size')
        payload[role]=fields
    bpy.ops.wm.open_mainfile(filepath=str(original),load_ui=False)
    s=bpy.context.scene;c=bpy.data.collections.get('CSD Directing')
    if not c:raise ValueError('Missing director collection')
    lights={o.name:o for o in c.objects if o.type=='LIGHT'}
    if set(lights)!={'CSD '+r for r in ROLES}:raise ValueError('Unexpected original light rig')
    for o in lights.values():
        if len(o.users_collection)!=1 or o.children or o.animation_data:raise ValueError('Shared/animated director light')
    for role,f in payload.items():
        # Only mutate existing director-owned objects; original scene lighting remains untouched.
        o=lights['CSD '+role];d=bpy.data.lights.new('CSD LumiFlow '+role,'AREA');o.data=d
        for k,v in f.items():
            if k!='matrix' and hasattr(d,k):setattr(d,k,v)
        o.matrix_world=Matrix(f['matrix']);o['csd_lumiflow_source']=str(src);o['csd_lumiflow_light']=mapping[role]
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(out))
if __name__=='__main__':main()
