"""Read-only evaluated Blender proxy exporter. Launch with --disable-autoexec."""
import argparse, json, math, sys
from pathlib import Path
import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
from coal_gate import load_spec, sha, require

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('spec',type=Path);p.add_argument('role',choices=['baseline','candidate']);p.add_argument('output',type=Path)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]); s,names,_=load_spec(a.spec); spec_hash=sha(a.spec)
source=Path(bpy.data.filepath); source_hash=sha(source)
require(source_hash==s[a.role+'_blend_sha256'],'wrong source blend')
scene=bpy.context.scene
require(scene.name==s['scene'] and scene.unit_settings.system=='METRIC' and abs(scene.unit_settings.scale_length-1)<1e-9,'reviewed metre scene required')
require(abs(scene.render.fps/scene.render.fps_base-s['fps'])<1e-9,'FPS mismatch')
objects=[scene.objects.get(n) for n in names]
require(all(o is not None and o.type=='EMPTY' for o in objects),'approved named EMPTY proxies required')
count=(s['end_frame']-s['start_frame'])*s['substeps']+1
frames=[]; matrices=[]
for i in range(count):
    f=s['start_frame']+i/s['substeps']; base=math.floor(f)
    scene.frame_set(base,subframe=f-base); dep=bpy.context.evaluated_depsgraph_get(); dep.update()
    frames.append(f); matrices.append([[list(row) for row in obj.evaluated_get(dep).matrix_world] for obj in objects])
require(sha(source)==source_hash and sha(a.spec)==spec_hash,'source changed')
result={'schema':'coal-blender-proxy-v1','spec_sha256':spec_hash,'source_sha256':source_hash,'role':a.role,'hero_id':s['hero_id'],'clip':s['clip'],'objects':names,'axes':s['axes'],'frames':frames,'time_s':[(f-frames[0])/s['fps'] for f in frames],'matrices':matrices}
with a.output.open('x') as f:json.dump(result,f,allow_nan=False,separators=(',',':'))
