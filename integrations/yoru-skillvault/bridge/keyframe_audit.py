"""Read-only Keyframe Coach on authorized source animations. Does not create/retarget any motion."""
import bpy,sys,json,hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from route_contract import motion_diagnostics
args=sys.argv[sys.argv.index('--')+1:]
source=Path(args[0]);out=Path(args[1]);out.mkdir(parents=True,exist_ok=True)
vendor=Path(__file__).resolve().parent/'vendor/keyframe-coach/audit.py'
exec(compile(vendor.read_bytes(),str(vendor),'exec'),globals())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source.resolve()))
arm=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'];assert len(arm)==1;arm=arm[0]
assert {'L_foot','R_foot'}.issubset({b.name for b in arm.pose.bones})
ad=arm.animation_data;assert ad
# Work only on imported working scene. NLA disabled for direct action audit, not exported.
ad.use_nla=False
actions=list(bpy.data.actions)
print('ACTIONS',[(x.name,x.frame_range[:]) for x in actions],flush=True)
rows=[]
for clip in ('Idle_A','Walk_Large','Walk_Cautious'):
 matches=[x for x in actions if x.name==clip or x.name.startswith(clip+'_') or x.name.startswith(clip+'.')]
 assert len(matches)==1,(clip,[x.name for x in actions])
 ad.action=matches[0]
 # Actual foot samples for every source clip; not whole-world collision/ground data.
 lines=audit(arm.name,engine='threejs',loop=True,feet=['L_foot','R_foot'])
 assert isinstance(lines,list) and lines and 'FEET checked' in '\n'.join(lines)
 rows.append({'clip':clip,'action':matches[0].name,'frame_range':list(matches[0].frame_range),'diagnostics':lines,'feedback':motion_diagnostics(lines),'scope':'native Blender source motion diagnostic; route warnings to Animation Quality, no generated replacement. Upstream audit floors fractional end frames to integers; loop warnings therefore advisory pending exact terminal-time sample. Foot-slide heuristic not whole-world contact proof.'})
report={'source':source.name,'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'blender':bpy.app.version_string,'keyframe_coach_git_blob':'1f3f0c1f1104fb0d34576f72497970ceefdeb7e7','source_only':True,'no_new_motion':True,'no_export':True,'rows':rows}
(out/'keyframe-proof.json').write_text(json.dumps(report,indent=2))
print('KEYFRAME_READ_ONLY_PASS',source.name,flush=True)
