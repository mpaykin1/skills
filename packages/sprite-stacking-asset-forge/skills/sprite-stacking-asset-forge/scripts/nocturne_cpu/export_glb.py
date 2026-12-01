"""NOCTURNE asset pipeline — step 4: export skinned GLB with every clip as its own animation.
Run: python export_glb.py   -> out/a017_full.glb (all detail) and out/a017_game.glb (decimated LOD, same rig/clips)
"""
import bpy, json, os
import os as _os
PIPE_OUT = _os.environ.get("NOCTURNE_OUT", _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "out")); _os.makedirs(PIPE_OUT, exist_ok=True)
OUT = PIPE_OUT + ""
def export(path, ratio):
    bpy.ops.wm.open_mainfile(filepath=f"{OUT}/a017_anim.blend")
    rig = bpy.data.objects["A017_rig"]; body = bpy.data.objects["A017_body"]
    for tr in rig.animation_data.nla_tracks: tr.mute = False
    rig.animation_data.action = None
    if ratio < 1:
        bpy.context.view_layer.objects.active = body
        m = body.modifiers.new("lod", "DECIMATE"); m.ratio = ratio
        bpy.ops.object.modifier_move_to_index(modifier="lod", index=0)
        bpy.ops.object.modifier_apply(modifier="lod")
    tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_animations=True, export_animation_mode="NLA_TRACKS",
                              export_skins=True, export_def_bones=True, export_yup=True, export_apply=True,
                              export_force_sampling=True, export_frame_step=1)
    return tris
info = {"a017_full.glb": export(f"{OUT}/a017_full.glb", 1.0), "a017_game.glb": export(f"{OUT}/a017_game.glb", 0.22)}
for k in info: info[k] = {"triangles": info[k], "bytes": os.path.getsize(f"{OUT}/{k}")}
json.dump(info, open(f"{OUT}/glb_report.json", "w"), indent=1); print("GLB", info)
