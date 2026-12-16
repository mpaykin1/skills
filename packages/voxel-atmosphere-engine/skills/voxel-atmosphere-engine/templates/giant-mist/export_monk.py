"""Run with Blender --background monk_v27.blend --python export_monk.py."""
import bpy,json
from pathlib import Path
o=bpy.data.objects['MONK_CONTINUOUS_ROBE']
m=o.data;m.calc_loop_triangles()
p=[float(a) for v in m.vertices for a in (v.co.x,v.co.z,-v.co.y)]
idx=[int(i) for t in m.loop_triangles for i in t.vertices]
out=Path(__file__).parent/'monk_mesh_export.json'
out.write_text(json.dumps({'position':p,'index':idx},separators=(',',':')),encoding='utf-8')
print(out)
