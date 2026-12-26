import bpy,json
from pathlib import Path
s=bpy.context.scene;proof=json.load(open('handoff/rootwood-idle-shift-receipt.json'));r=proof[1];assert r['dx']==-.35 and all(not x for x in r['contacts']) and abs(r['minTerrainGap']-r['originalMinTerrainGap'])<1e-8
p=bpy.data.objects['ASSET rootwood-83-high'];old=list(p.location);p.location.x-=.35;bpy.context.view_layer.update()
print('ROOTWOOD EXACT NO CONTACT SHIFT',old,list(p.location),r['minTerrainGap'])
f=Path('native-actors-W-proof.json');d=json.loads(f.read_text());d['titan']['rootwood-83']['final_world_idle_shift']={'original':old,'final':list(p.location),'exact_native_13_samples':r,'no_source_joint_changes':True};f.write_text(json.dumps(d,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Living-Actors-W-native-final.blend').resolve()),compress=True)
