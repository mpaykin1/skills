"""CPU Open Skin authoring stage; source .blend is never overwritten.
Usage: blender -b original.blend --python open_skin_cpu.py -- --prepared DIR --mesh NAME --out skin.blend
"""
import argparse
import importlib
import pathlib
import sys
import bpy

def finished(result, label):
    if "FINISHED" not in result:
        raise RuntimeError(label + " did not finish: " + str(result))

def main():
    args = argparse.ArgumentParser()
    args.add_argument("--prepared", type=pathlib.Path, required=True)
    args.add_argument("--mesh", required=True)
    args.add_argument("--out", type=pathlib.Path, required=True)
    args.add_argument("--size", choices=["512","1024","2048"], default="1024")
    args.add_argument("--samples", type=int, default=16)
    args.add_argument("--tone", default="LIGHT")
    args.add_argument("--condition", default="WEATHERED")
    a = args.parse_args(sys.argv[sys.argv.index("--")+1:])
    src = pathlib.Path(bpy.data.filepath).resolve()
    out = a.out.resolve()
    if not src.is_file() or out == src or out.exists() or out.suffix != ".blend":
        raise RuntimeError("Use a saved source and a new .blend output")
    if a.samples < 1 or a.samples > 128:
        raise RuntimeError("CPU sample budget exceeded")
    obj = bpy.data.objects.get(a.mesh)
    if obj is None or obj.type != "MESH" or not obj.data.uv_layers:
        raise RuntimeError("Select an actual original mesh with authored UVs")
    if obj.data.users != 1 or len(obj.material_slots) != 1:
        raise RuntimeError("Shared mesh or multi-material object is protected")
    mat = obj.material_slots[0].material
    if mat and (mat.users > 1 or (mat.use_nodes and any(n.type == "TEX_IMAGE" for n in mat.node_tree.nodes))):
        raise RuntimeError("Existing authored/shared textures are protected")
    if obj.library or obj.data.library:
        raise RuntimeError("Linked source is protected")
    package = a.prepared.resolve() / "open_skin-source" / "open_skin"
    if not (package / "__init__.py").is_file():
        raise RuntimeError("Run prepare_creature_addons.py for Open Skin first")
    sys.path.insert(0, str(package.parent))
    addon = importlib.import_module("open_skin")
    addon.register()
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    # Only explicitly selected mesh in a separate output; keep rig and source.
    before = (len(obj.data.vertices),len(obj.data.polygons),tuple(g.name for g in obj.vertex_groups),
              tuple(k.name for k in obj.data.shape_keys.key_blocks) if obj.data.shape_keys else (),
              tuple((m.name,m.type) for m in obj.modifiers))
    finished(bpy.ops.open_skin.add(tone=a.tone,condition=a.condition,shared=False),"Open Skin material")
    settings = bpy.context.scene.open_skin
    settings.bake_size = a.size
    settings.bake_samples = a.samples
    settings.bake_maps = {"NORMAL","ALBEDO","ROUGHNESS","CAVITY"}
    settings.bake_save = False
    bpy.context.scene.cycles.device = "CPU"
    finished(bpy.ops.open_skin.bake(),"Open Skin CPU bake")
    mat = obj.material_slots[0].material
    for key in settings.bake_maps:
        n = mat.node_tree.nodes.get("OpenSkin Bake " + key)
        if n is None or n.image is None or tuple(n.image.size)!=(int(a.size),int(a.size)):
            raise RuntimeError("Missing baked map: " + key)
    after = (len(obj.data.vertices),len(obj.data.polygons),tuple(g.name for g in obj.vertex_groups),
             tuple(k.name for k in obj.data.shape_keys.key_blocks) if obj.data.shape_keys else (),
             tuple((m.name,m.type) for m in obj.modifiers))
    if before != after:
        raise RuntimeError("Protected geometry/rig signature changed")
    out.parent.mkdir(parents=True,exist_ok=True)
    finished(bpy.ops.wm.save_as_mainfile(filepath=str(out),copy=True),"Save new skin candidate")

if __name__ == "__main__":
    main()
