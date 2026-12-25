import os
import bpy, json, hashlib, time, pathlib
from mathutils import Vector
P=pathlib.Path(os.environ.get('FUSION_DIR','.'));s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=40;s.cycles.use_denoising=False;s.render.resolution_percentage=75;s.render.threads_mode='FIXED';s.render.threads=8
# Local renderer is explicitly CPU. Original 3D scene unchanged; exact evaluated native frames.
l=json.load(open(P/'world-layout-overgrown.json'));cam=s.camera;frames=[]
for j in [0,1]:
 xyz,target,lens=l['cameras'][j];cam.location=xyz;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;s.render.filepath=str(P/'renders'/f'Overgrown-CPU-{j}.png');t=time.time();bpy.ops.render.render(write_still=True);frames.append({'file':f'Overgrown-CPU-{j}.png','seconds':time.time()-t,'sha256':hashlib.sha256(pathlib.Path(s.render.filepath).read_bytes()).hexdigest(),'camera':xyz,'target':target});print('FRAME DONE',frames[-1],flush=True);(P/'overgrown-cpu-receipt.json').write_text(json.dumps({'device':'CPU','source_sha256':hashlib.sha256((P/'Unified-Violet-World-Overgrown.blend').read_bytes()).hexdigest(),'frames':frames,'samples':40},indent=2))
