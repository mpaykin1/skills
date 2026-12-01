"""NOCTURNE asset pipeline — prop: CITY-21 roof catwalk (steel truss bridge between waterfront roofs).
Run: python build_catwalk.py -- --dx 2.1 --dy 0.588 --out out/catwalk
Geometry in game units (1 unit = city model unit). Built from bevelled structural members (chords, posts,
diagonal braces, grating slats, handrails, end brackets). Exports .blend, GLB and a front sprite rendered in
the city sprite convention (76 px per unit, ground pivot = lower deck end) plus a walkable-surface record.
"""
import bpy, bmesh, sys, os, json, math
import os as _os
PIPE_OUT = _os.environ.get("NOCTURNE_OUT", _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "out")); _os.makedirs(PIPE_OUT, exist_ok=True)
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = dict(zip(argv[::2], argv[1::2]))
DX, DY = float(opt.get("--dx", "2.1")), float(opt.get("--dy", "0.588")); OUT = opt.get("--out", PIPE_OUT + "/catwalk")
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r=0.6, m=0.7):
    x = bpy.data.materials.new(n); x.use_nodes = True; p = x.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*c, 1); p.inputs["Roughness"].default_value = r; p.inputs["Metallic"].default_value = m; return x
IRON = mat("CITY21_iron_rail", (0.30, 0.285, 0.23), 0.55, 0.6)
DARK = mat("CITY21_iron_dark", (0.05, 0.05, 0.045), 0.7, 0.6)
L = math.hypot(DX, DY); ang = math.atan2(DY, DX)
W = 0.36                     # deck width (depth, along Y)
parts = []
def beam(a, b, w, h, m, up=Vector((0, 0, 1))):
    a, b = Vector(a), Vector(b); d = b - a; ln = d.length
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * ln, v.co.y * w, v.co.z * h))
    me = bpy.data.meshes.new("m"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("beam", me); bpy.context.collection.objects.link(o)
    x = d.normalized(); z = up - x * up.dot(x)
    if z.length < 1e-4: z = Vector((0, 1, 0)) - x * x.y
    z.normalize(); y = z.cross(x)
    o.matrix_world = Matrix.Translation((a + b) / 2) @ Matrix((x, y, z)).transposed().to_4x4()
    o.data.materials.append(m)
    bv = o.modifiers.new("b", "BEVEL"); bv.width = min(w, h) * 0.18; bv.segments = 2
    parts.append(o); return o
P = lambda s, y, z=0.0: Vector((math.cos(ang) * s, y, math.sin(ang) * s + z))
N = 9  # truss panels
for y in (-W / 2, W / 2):
    beam(P(0, y), P(L, y), 0.035, 0.05, DARK)                         # bottom chord (stringer)
    beam(P(0, y, 0.52), P(L, y, 0.52), 0.03, 0.03, IRON)              # handrail
    beam(P(0, y, 0.27), P(L, y, 0.27), 0.018, 0.018, IRON)            # mid rail
    for i in range(N + 1):
        s = L * i / N
        beam(P(s, y, 0.0), P(s, y, 0.52), 0.022, 0.022, IRON, up=Vector((1, 0, 0)))  # posts (vertical in world)
        if i < N:
            s2 = L * (i + 1) / N
            beam(P(s, y, 0.02), P(s2, y, 0.25), 0.012, 0.012, IRON)      # diagonal brace
for i in range(int(L / 0.055)):
    s = 0.03 + i * 0.055
    beam(P(s, -W / 2), P(s, W / 2), 0.03, 0.012, DARK, up=Vector((0, 0, 1)))       # grating slats
for s in (0.0, L):
    beam(P(s, -W / 2 - 0.03, -0.09), P(s, W / 2 + 0.03, -0.09), 0.06, 0.08, DARK)   # end brackets
    beam(P(s, -W / 2, -0.09), P(s, -W / 2, 0.0), 0.03, 0.03, DARK, up=Vector((1, 0, 0)))
    beam(P(s, W / 2, -0.09), P(s, W / 2, 0.0), 0.03, 0.03, DARK, up=Vector((1, 0, 0)))
for o in parts:
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.ops.object.modifier_apply(modifier="b")
for x in bpy.context.selected_objects: x.select_set(False)
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
ob = bpy.context.object; ob.name = "CITY-21_catwalk"
tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
bpy.ops.wm.save_as_mainfile(filepath=f"{OUT}/city21_catwalk.blend")
bpy.ops.export_scene.gltf(filepath=f"{OUT}/city21_catwalk.glb", export_format="GLB")
# sprite: city convention 76 px/unit, front view with slight elevation, transparent
sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__))); import look
PX = 76; margin = 0.12
wu, hu = DX + 2 * margin, DY + 0.52 + 0.09 + 2 * margin + 0.1
res = (round(wu * PX), round(hu * PX))
cam = look.setup(res=res, ortho=max(wu, hu), samples=24)
cx, cz = DX / 2, (DY + 0.52 - 0.09) / 2
cam.location = Vector((cx, -8, cz + 8 * math.tan(math.radians(9)))); cam.rotation_euler = (math.radians(90 - 9), 0, 0)
bpy.context.scene.render.filepath = f"{OUT}/city21_catwalk.png"; bpy.ops.render.render(write_still=True)
# pivot: lower deck end (world 0,0,0) projected; ortho scale covers max(wu,hu) along the larger image side
sx = res[0] / max(wu, hu) if res[0] >= res[1] else res[1] / max(wu, hu)
ox = res[0] / 2 + (0 - cx) * sx
oy = res[1] / 2 - (0 - cz) * sx * math.cos(math.radians(9))
meta = {"id": "CITY-21", "name": "Мостик между крышами", "w": res[0], "h": res[1], "origin": [ox, oy], "scale": sx, "dx": DX, "dy": DY,
        "deck_width": W, "triangles": tris, "walk_surface": [[0, 0], [DX, DY]], "rail_height": 0.52}
json.dump(meta, open(f"{OUT}/city21_catwalk.json", "w"), indent=1); print("CATWALK", meta)
