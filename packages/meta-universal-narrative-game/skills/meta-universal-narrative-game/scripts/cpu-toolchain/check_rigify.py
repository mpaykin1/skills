"""Verify the installed Blender/Rigify and native glTF exporter in isolation."""
import json
import struct
import tempfile
from pathlib import Path

import bpy
import numpy

bpy.ops.preferences.addon_enable(module="rigify")
bpy.ops.object.armature_human_metarig_add()
bpy.ops.pose.rigify_generate()
rig = bpy.context.object
assert rig.type == "ARMATURE" and len(rig.data.bones) > 100

# A skinned triangle is only a fixture for the exporter. Nothing is published.
mesh = bpy.data.meshes.new("Export probe")
mesh.from_pydata([(0, 0, 0), (0.2, 0, 0), (0, 0, 0.2)], [], [(0, 1, 2)])
probe = bpy.data.objects.new("Export probe", mesh)
bpy.context.scene.collection.objects.link(probe)
bone = next(bone for bone in rig.data.bones if bone.use_deform)
probe.vertex_groups.new(name=bone.name).add([0, 1, 2], 1.0, "REPLACE")
probe.modifiers.new("Skin", "ARMATURE").object = rig
pose = rig.pose.bones[bone.name]
pose.keyframe_insert(data_path="location", frame=1)
pose.location.x += 0.05
pose.keyframe_insert(data_path="location", frame=12)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
probe.select_set(True)

with tempfile.TemporaryDirectory() as temp:
    target = Path(temp) / "probe.glb"
    result = bpy.ops.export_scene.gltf(
        filepath=str(target), export_format="GLB", use_selection=True
    )
    assert result == {"FINISHED"}
    data = target.read_bytes()
    chunk_size, chunk_type = struct.unpack_from("<I4s", data, 12)
    assert data.startswith(b"glTF") and chunk_type == b"JSON"
    doc = json.loads(data[20:20 + chunk_size])
    assert doc.get("skins") and doc.get("meshes") and doc.get("animations")

print(f"Blender {bpy.app.version_string}, NumPy {numpy.__version__}, {len(rig.data.bones)} Rigify bones, animated skin GLB exported")
