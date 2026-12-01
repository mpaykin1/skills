"""NOCTURNE asset pipeline — step 5: genuine RGBA horizontal volume slices of posed frames (sprite stacking).

Run: python slice_volume.py -- --slices 64 --grid 72 --every 4 --out out/slices
For each sampled frame of each clip the evaluated (skinned) mesh is cut into N horizontal layers.
Solidity is computed with winding-number rays (overlapping closed shells handled correctly):
for every slice row a ray is cast along +X repeatedly; entering faces (n.d<0) increment depth, exiting decrement.
Pixel colour = material base colour of the entry surface, lit by a fixed moon key using the hit normal,
emissive materials stay bright. Output per pose: one PNG strip (N tiles, bottom slice first) + JSON metadata.
"""
import bpy, sys, json, os, math
import os as _os
PIPE_OUT = _os.environ.get("NOCTURNE_OUT", _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "out")); _os.makedirs(PIPE_OUT, exist_ok=True)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = dict(zip(argv[::2], argv[1::2]))
NS = int(opt.get("--slices", "64")); G = int(opt.get("--grid", "72")); EVERY = int(opt.get("--every", "4"))
OUT = opt.get("--out", PIPE_OUT + "/slices"); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=PIPE_OUT + "/a017_anim.blend")
clips = json.load(open(PIPE_OUT + "/clips.json"))
rig = bpy.data.objects["A017_rig"]; body = bpy.data.objects["A017_body"]
for tr in rig.animation_data.nla_tracks: tr.mute = True
HALF = 0.62; ZMAX = 2.05   # metres: sampling box x,y in [-HALF,HALF], z in [0,ZMAX]
cols = []
emis = []
for m in body.data.materials:
    p = m.node_tree.nodes["Principled BSDF"]
    cols.append(tuple(p.inputs["Base Color"].default_value)[:3])
    emis.append(tuple(p.inputs["Emission Color"].default_value)[:3] if p.inputs["Emission Strength"].default_value > 0 else None)
KEY = Vector((-0.45, -0.55, 0.70)).normalized()
from PIL import Image
def slice_pose():
    dg = bpy.context.evaluated_depsgraph_get()
    ev = body.evaluated_get(dg); me = ev.to_mesh()
    verts = [body.matrix_world @ v.co for v in me.vertices]
    polys = [tuple(p.vertices) for p in me.polygons]; mats = [p.material_index for p in me.polygons]
    bvh = BVHTree.FromPolygons(verts, polys)
    ev.to_mesh_clear()
    img = Image.new("RGBA", (G * NS, G), (0, 0, 0, 0)); px = img.load(); filled = 0
    d = Vector((1, 0, 0)); cell = 2 * HALF / G
    for k in range(NS):
        z = (k + 0.5) / NS * ZMAX
        for j in range(G):
            y = -HALF + (j + 0.5) * cell
            o = Vector((-HALF - 0.05, y, z)); depth = 0; xs = o.x; colour = None
            spans = []
            for _ in range(64):
                loc, nrm, idx, dist = bvh.ray_cast(o, d)
                if loc is None: break
                enter = nrm.dot(d) < 0
                if enter:
                    if depth == 0: xs = loc.x; m = mats[idx]
                    depth += 1
                    if depth == 1:
                        c = cols[m]; e = emis[m]
                        lit = 0.32 + 0.68 * max(0.0, nrm.dot(KEY))
                        colour = e if e else tuple(min(1, ch * lit * 1.6) for ch in c)
                else:
                    depth = max(0, depth - 1)
                    if depth == 0: spans.append((xs, loc.x, colour))
                o = loc + d * 1e-4
            for x0, x1, colour in [sp for sp in spans if sp[2] is not None]:
                i0 = max(0, int((x0 + HALF) / cell)); i1 = min(G - 1, int((x1 + HALF) / cell))
                for i in range(i0, i1 + 1):
                    # tile k, image x = k*G + i (x axis), image y = G-1-j (y axis: -Y = front at bottom of tile)
                    px[k * G + i, j] = tuple(int(255 * max(0, min(1, ch))) for ch in colour) + (255,); filled += 1
    return img, filled
meta = {"slices": NS, "grid": G, "cell_m": 2 * HALF / G, "z_max_m": ZMAX, "box_half_m": HALF, "layout": "horizontal strip, tile k = slice k (bottom first)", "poses": {}}
ONLY = opt.get("--clips")
for name, c in clips.items():
    if ONLY and name not in ONLY.split(","): continue
    rig.animation_data.action = bpy.data.actions[f"A017_{name}"]
    fr = list(range(1, c["frames"] + 1, EVERY))
    for f in fr:
        bpy.context.scene.frame_set(f)
        img, filled = slice_pose()
        fn = f"{name}_{f - 1:03d}.png"; img.save(f"{OUT}/{fn}")
        meta["poses"][f"{name}/{f - 1}"] = {"file": fn, "solid_px": filled}
    print("SLICED", name, len(fr), flush=True)
json.dump(meta, open(f"{OUT}/slices_meta.json", "w"), indent=1)
