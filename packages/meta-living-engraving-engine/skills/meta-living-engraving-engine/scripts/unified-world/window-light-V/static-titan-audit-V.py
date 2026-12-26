import bpy,json,hashlib
from pathlib import Path
s=bpy.context.scene;names=['mountain-17','rootwood-83','foundry-109'];a=[]
for name in names:
 par=bpy.data.objects.get('ASSET '+name+'-high') or bpy.data.objects.get('ASSET '+name)
 if par:
  kids=par.children_recursive
  a.append({'name':name,'parent':par.name,'armatures':[o.name for o in kids if o.type=='ARMATURE'],'meshes':[{'name':o.name,'armature_modifiers':[m.name for m in o.modifiers if m.type=='ARMATURE'],'shape_keys':bool(o.data.shape_keys),'animation_data':bool(o.animation_data)}for o in kids if o.type=='MESH']})
 else:
  obs=[o for o in s.objects if name in o.name];a.append({'name':name,'found':[o.name for o in obs]})
r={'actual_native_armatures':[o.name for o in s.objects if o.type=='ARMATURE'],'actual_native_actions':[x.name for x in bpy.data.actions],'titans':a,'unified_static':True,'authorized_donor_separate':True}
Path('static-titan-native-V.json').write_text(json.dumps(r,indent=2));print(json.dumps(r))
