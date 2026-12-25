import os
import bpy, pathlib,hashlib,time,json
from mathutils import Vector
P=pathlib.Path(os.environ.get('FUSION_DIR','.'));s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=36;s.cycles.use_denoising=False;s.render.resolution_percentage=75;s.render.threads_mode='FIXED';s.render.threads=8
cam=s.camera;xyz=[2.8,8.2,4.8];target=[10.4,15,1.2];cam.location=xyz;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=29
s.render.filepath=str(P/'renders/Overgrown-CPU-ground.png');t=time.time();bpy.ops.render.render(write_still=True);(P/'ground-render-receipt.json').write_text(json.dumps({'device':'CPU','samples':36,'source_sha256':hashlib.sha256((P/'Unified-Violet-World-Overgrown.blend').read_bytes()).hexdigest(),'sha256':hashlib.sha256(pathlib.Path(s.render.filepath).read_bytes()).hexdigest(),'camera':xyz,'target':target,'seconds':time.time()-t},indent=2));print('GROUND FRAME DONE')
