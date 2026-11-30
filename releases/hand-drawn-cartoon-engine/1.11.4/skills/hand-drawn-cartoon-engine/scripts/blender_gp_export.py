"""Run INSIDE Blender, on an approved .blend containing authored Grease Pencil art and rig.
No drawing generation, no rig modification, no saving the input scene.
"""
import argparse, json, math, sys
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view


def export(cfg, out):
    if bpy.app.version < (4, 3, 0):
        raise RuntimeError('Blender >=4.3 required; verify actual installed version')
    if cfg.get('approved') is not True or not cfg.get('actorId') or not cfg.get('clipId'):
        raise ValueError('Author-approved source and IDs required')
    scene = bpy.context.scene
    camera = scene.camera
    if camera is None or camera.data.type != 'ORTHO':
        raise ValueError('Fixed orthographic camera required')
    rig = scene.objects.get(cfg['rig'])
    if rig is None or rig.type != 'ARMATURE':
        raise ValueError('Existing authored armature required')
    art = [scene.objects.get(name) for name in cfg['artObjects']]
    if not art or any(o is None or o.type != 'GREASEPENCIL' for o in art):
        raise ValueError('Existing Grease Pencil art objects required')
    if any(o.hide_render for o in art):
        raise ValueError('Approved art must be render-visible')
    mapping = cfg['bodyBones']; root = cfg['rootBone']
    if not isinstance(mapping, dict) or not mapping or any(not isinstance(k,str) or not k for k in mapping):
        raise ValueError('Map Rapier body IDs to Blender bone names')
    if any(rig.pose.bones.get(b) is None for b in [root, *mapping.values()]):
        raise ValueError('Unknown mapped bone')
    if not any(c.type=='IK' and not c.mute and c.influence>0 for b in rig.pose.bones for c in b.constraints):
        raise ValueError('No active authored IK constraint found')
    a,b = cfg['start'],cfg['end']
    if type(a) is not int or type(b) is not int or not 1<=a<=b or b-a>1200:
        raise ValueError('Invalid explicit frame range')
    fps=scene.render.fps/scene.render.fps_base
    if not math.isfinite(fps) or fps<=0: raise ValueError('Invalid source FPS')
    if scene.render.pixel_aspect_x != scene.render.pixel_aspect_y or scene.render.use_border:
        raise ValueError('Square pixels and full render frame required')
    scene.render.resolution_percentage=100
    w,h=scene.render.resolution_x,scene.render.resolution_y
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.color_depth='8'
    # Export from a dedicated artist-prepared transparent scene. Never silently hide objects.
    if any(o.type in {'MESH','CURVE','SURFACE','FONT','META','GREASEPENCIL','VOLUME','POINTCLOUD','CURVES'} and not o.hide_render and o not in art for o in scene.objects):
        raise ValueError('Use a dedicated actor-only scene, with other art excluded')
    frames=[]; baseline=None; reference_lengths={}
    def projected(obj,bone,cam):
        p=world_to_camera_view(scene,cam,obj.matrix_world @ bone.head)
        q=world_to_camera_view(scene,cam,obj.matrix_world @ bone.tail)
        dx,dy=(q.x-p.x)*w,(q.y-p.y)*h
        length=math.hypot(dx,dy)
        if length<1e-5: raise ValueError('Degenerate projected bone')
        return [p.x*w,(1-p.y)*h], math.atan2(dy,dx), length
    for n in range(a,b+1):
        scene.frame_set(n); bpy.context.view_layer.update()
        dg=bpy.context.evaluated_depsgraph_get(); ev=rig.evaluated_get(dg); cam=camera.evaluated_get(dg)
        # Fixed camera and framing; rotation and zoom must not masquerade as body motion.
        signature=[v for row in cam.matrix_world for v in row]+[cam.data.ortho_scale,cam.data.shift_x,cam.data.shift_y]
        if baseline is None: baseline=signature
        if any(abs(x-y)>1e-6 for x,y in zip(signature,baseline)): raise ValueError('Animated camera not allowed')
        pivot,root_angle,_=projected(ev,ev.pose.bones[root],cam)
        angles={}
        for body,name in mapping.items():
            _,angle,length=projected(ev,ev.pose.bones[name],cam)
            ref=reference_lengths.setdefault(body,length)
            if abs(length/ref-1)>.03: raise ValueError(f'Nonplanar or stretched projected segment {body} at {n}')
            d=angle-root_angle; angles[body]=math.atan2(math.sin(d),math.cos(d))
        if not 0<=pivot[0]<=w or not 0<=pivot[1]<=h: raise ValueError('Root out of frame')
        scene.render.filepath=str(out/f'cel.{n:06}.png')
        bpy.ops.render.render(write_still=True)
        if not Path(scene.render.filepath).is_file(): raise RuntimeError('Render file missing')
        frames.append(dict(number=n,pivot=pivot,angles=angles,duration=1/fps))
    meta=dict(approved=True,actorId=cfg['actorId'],clipId=cfg['clipId'],source=cfg['source'],fps=fps,loop=cfg.get('loop',True),frames=frames)
    (out/'meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf8')

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('config');p.add_argument('output');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]); out=Path(a.output).resolve();out.mkdir(exist_ok=False,parents=True);export(json.loads(Path(a.config).read_text(encoding='utf8')),out)
