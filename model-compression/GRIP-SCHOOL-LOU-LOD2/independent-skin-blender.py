import bpy,math,json,struct
from pathlib import Path
r=Path(__file__).resolve().parent;bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(r/'LOD2-decoded/cpu-audit-decoded.glb'));sc=bpy.context.scene;obj=bpy.data.objects['lou_Crowd'];rig=bpy.data.objects['Powell'];rec=json.loads((r/'runtime-cpu-test-receipt-r2.json').read_text());ad=rig.animation_data
for a,clip in enumerate(rec['animations']):
 t=next(t for t in ad.nla_tracks if t.name==clip['name']);ad.action=t.strips[0].action
 for tr in ad.nla_tracks:tr.mute=True
 for s in clip['snapshots']:
  f=s['seconds']*sc.render.fps;sc.frame_set(math.floor(f),subframe=f-math.floor(f));bpy.context.view_layer.update();ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh();coords=[]
  for v in me.vertices:
   w=ev.matrix_world@v.co;coords.extend((w.x,w.z,-w.y))
  with (r/f'blender-{a}-{round(100*s["phase"])}.xyz').open('xb') as f:f.write(struct.pack('<'+'f'*len(coords),*coords))
  ev.to_mesh_clear()
print('Independent point count:',len(coords)//3)
