"""Rebake original W14 static visibility after adding authorized hero; moving titans excluded from static map."""
import bpy
from pathlib import Path
removed=[]
for o in list(bpy.context.scene.objects):
 if o.name.startswith('W rigged '):removed.append(o.name);bpy.data.objects.remove(o,do_unlink=True)
assert len(removed)==3,removed
bpy.context.view_layer.update()
print('MOVING OCCLUDERS EXCLUDED',removed)
exec(compile(Path('native-static-depth-V.py').read_text(),'native-static-depth-V.py','exec'))
