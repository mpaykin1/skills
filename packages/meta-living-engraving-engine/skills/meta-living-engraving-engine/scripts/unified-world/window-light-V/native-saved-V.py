import bpy,json,os,hashlib,struct,numpy as np
from pathlib import Path
s=bpy.context.scene
t=Path('native-light-V.py').read_text()
exec(t[t.index('def array('):t.index('old=list(s.objects)')])
mode=os.environ['V_MODE'];old=[o for o in s.objects if not o.name.startswith('V motivated window ')];ms=mesh_signature(old);lights=light_signature(old);new=[o for o in s.objects if o.name.startswith('V motivated window ')]
proof=json.load(open('native-V-proof.json'));assert ms==proof['old_mesh_signature'];assert len(lights)==32
result={'geometry':ms,'old_light_signature':hashlib.sha256(json.dumps(lights,sort_keys=True).encode()).hexdigest(),'old_lights':len(lights),'new_light_count':len(new)}
if mode=='new':
 by={(r['family'],r['id']):r for r in proof['native_optical_checks']};assert len(new)==len(by)==47
 for o in new:
  k=(o['VwindowFamily'],o['VwindowIndex']);r=by[k];assert max(abs(o.location[i]-r['source'][i])for i in range(3))<1e-6;assert o.data.type=='POINT' and o.data.energy>0 and o['VactualSource']
 m=bpy.data.materials['U shared windowGlass'];assert any(n.type=='LIGHT_PATH'for n in m.node_tree.nodes) and any(n.type=='BSDF_TRANSPARENT'for n in m.node_tree.nodes);assert any(n.type=='BSDF_PRINCIPLED'and abs(n.inputs['IOR'].default_value-1.45)<.001 and n.inputs['Transmission Weight'].default_value>.99 for n in m.node_tree.nodes)
 result['light_origins_exact']=True;result['native_visible_glass_physical']=True
else:assert len(new)==0
Path('native-saved-'+mode+'-V.json').write_text(json.dumps(result,indent=2));print(mode,result)
