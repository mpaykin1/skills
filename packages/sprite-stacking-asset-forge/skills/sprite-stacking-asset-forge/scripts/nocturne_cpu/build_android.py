"""NOCTURNE asset pipeline — step 1: author android A-017 in Blender (bpy, CPU, deterministic).

Run:  python build_android.py --out out/a017_model.blend
Creates a Rigify human metarig skeleton (real deform armature), a detailed segmented
android body (lofted shells with bevels, engraved seam bands, joints, fingers), binds every
segment to its bone and saves a .blend source file plus a JSON part report.
No randomness: identical input -> identical geometry.
"""
import bpy, bmesh, addon_utils, math, json, sys, argparse, hashlib
from mathutils import Vector, Matrix

ap = argparse.ArgumentParser()
ap.add_argument("--out", default="out/a017_model.blend")
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("rigify", default_set=True)
SCALE = 0.93  # metarig 1.98 m -> 1.84 m android

# ---------------------------------------------------------------- skeleton
bpy.ops.object.armature_human_metarig_add()
rig = bpy.context.object
rig.name = "A017_rig"; rig.data.name = "A017_skeleton"
KEEP = ["spine", "spine.001", "spine.002", "spine.003", "spine.004", "spine.005", "spine.006"]
for s in "LR":
    KEEP += [f"{n}.{s}" for n in ["shoulder", "upper_arm", "forearm", "hand", "thigh", "shin", "foot", "toe",
                                   "palm.01", "palm.02", "palm.03", "palm.04",
                                   "thumb.01", "thumb.02", "thumb.03"] +
             [f"f_{f}.0{i}" for f in ["index", "middle", "ring", "pinky"] for i in (1, 2, 3)]]
bpy.ops.object.mode_set(mode="EDIT")
eb = rig.data.edit_bones
for b in list(eb):
    if b.name not in KEEP:
        eb.remove(b)
for b in eb:
    b.head *= SCALE; b.tail *= SCALE
    b.use_deform = True
bpy.ops.object.mode_set(mode="OBJECT")
B = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in rig.data.bones}

# ---------------------------------------------------------------- materials
def mat(name, rgb, rough=0.5, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m
M = {
    "shell": mat("A017_shell_ceramic", (0.40, 0.375, 0.29), 0.62),
    "shell2": mat("A017_shell_worn", (0.13, 0.125, 0.095), 0.7),
    "frame": mat("A017_frame_graphite", (0.030, 0.032, 0.028), 0.45, 0.6),
    "joint": mat("A017_joint_bronze", (0.22, 0.17, 0.10), 0.38, 0.85),
    "seam": mat("A017_seam_engraved", (0.012, 0.012, 0.010), 0.9),
    "visor": mat("A017_visor_glow", (0.2, 0.16, 0.08), 0.2, 0.0, (1.0, 0.80, 0.46), 7.0),
    "core": mat("A017_core_glow", (0.2, 0.16, 0.08), 0.3, 0.0, (0.98, 0.72, 0.38), 4.0),
}
MAT_ORDER = list(M)

PARTS = []  # (object, bone)

def frame_from(axis, up_hint=Vector((0, -1, 0))):
    """Orthonormal frame (u, v, w=axis). u points roughly toward up_hint projected."""
    w = axis.normalized()
    u = up_hint - w * up_hint.dot(w)
    if u.length < 1e-4:
        u = Vector((1, 0, 0)) - w * w.x
    u.normalize(); v = w.cross(u)
    return u, v, w

def loft(name, bone, a, b, profile, seg=20, mats=None, front=Vector((0, -1, 0)), offset=Vector(),
         seams=(), caps=True, bevel=0.004, subdiv=1, squash=None):
    """Lofted shell between points a->b. profile: [(t, rx, ry, dy)] rx along v (side), ry along u (front).
    dy shifts ring toward front. seams: t positions that become engraved inset bands."""
    u, v, w = frame_from(b - a, front)
    L = (b - a).length
    bm = bmesh.new()
    rings = []
    prof = sorted(profile)
    # insert seam bands as 3 rings: edge, inset, edge
    def at(t):
        for i in range(len(prof) - 1):
            if prof[i][0] <= t <= prof[i + 1][0]:
                k = (t - prof[i][0]) / max(1e-9, prof[i + 1][0] - prof[i][0])
                k = k * k * (3 - 2 * k)
                return tuple(prof[i][j] + (prof[i + 1][j] - prof[i][j]) * k for j in range(4))
        return prof[0] if t < prof[0][0] else prof[-1]
    ts = sorted(set([p[0] for p in prof] + [x for s in seams for x in (s - 0.012, s, s + 0.012)]))
    seam_ts = set(seams)
    for t in ts:
        _, rx, ry, dy = at(t)
        inset = 0.9 if t in seam_ts else 1.0
        ring = []
        for i in range(seg):
            ang = 2 * math.pi * i / seg
            c, s = math.cos(ang), math.sin(ang)
            # superellipse for machined look
            e = 2.6
            cx = math.copysign(abs(c) ** (2 / e), c); sx = math.copysign(abs(s) ** (2 / e), s)
            p = a + w * (t * L) + u * (cx * ry * inset + dy) + v * (sx * rx * inset) + offset
            ring.append(bm.verts.new(p))
        rings.append((t, ring))
    faces = []
    for (t0, r0), (t1, r1) in zip(rings, rings[1:]):
        mi = MAT_ORDER.index("seam") if (t0 in seam_ts or t1 in seam_ts) and abs(t1 - t0) < 0.02 else 0
        for i in range(seg):
            f = bm.faces.new((r0[i], r0[(i + 1) % seg], r1[(i + 1) % seg], r1[i]))
            f.material_index = mi; faces.append(f)
    if caps:
        for _, r in (rings[0], rings[-1]):
            f = bm.faces.new(r if _ == rings[-1][0] else list(reversed(r)))
            f.material_index = 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    mats = mats or ["shell"]
    for mname in mats:
        ob.data.materials.append(M[mname])
    # slot 0 = primary material, seam faces need seam slot
    if "seam" not in mats:
        ob.data.materials.append(M["seam"])
        si = len(ob.data.materials) - 1
        for poly in ob.data.polygons:
            if poly.material_index == MAT_ORDER.index("seam"):
                poly.material_index = si
            else:
                poly.material_index = 0
    for poly in ob.data.polygons:
        poly.use_smooth = True
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL"); m.width = bevel; m.segments = 2; m.limit_method = "ANGLE"
    if subdiv:
        m = ob.modifiers.new("subd", "SUBSURF"); m.levels = subdiv; m.render_levels = subdiv
    PARTS.append((ob, bone))
    return ob

def H(n): return B[n][0]
def T(n): return B[n][1]
def lerp(a, b, k): return a + (b - a) * k

# ---------------------------------------------------------------- body authoring
# pelvis / hips
sp0 = H("spine")
loft("pelvis_frame", "spine", sp0 + Vector((0, 0, -0.10)), sp0 + Vector((0, 0, 0.09)),
     [(0, .125, .085, 0), (.5, .165, .105, 0), (1, .14, .095, 0)], seg=24, mats=["frame"], seams=(0.5,))
loft("pelvis_belt", "spine", sp0 + Vector((0, 0, 0.055)), sp0 + Vector((0, 0, 0.10)),
     [(0, .172, .112, 0), (1, .168, .11, 0)], seg=28, mats=["joint"], bevel=0.003)
for side, sx in (("L", 1), ("R", -1)):
    # hip skirt plates (front-side tassets)
    c = sp0 + Vector((sx * 0.12, -0.035, -0.04))
    loft(f"tasset.{side}", "spine", c + Vector((0, 0, 0.06)), c + Vector((sx * 0.025, -0.01, -0.13)),
         [(0, .055, .022, 0), (.6, .06, .02, -.004), (1, .045, .014, -.008)], seg=16, mats=["shell2"], seams=(0.45,))
# abdomen: segmented rings
s1h, s1t = H("spine.001"), T("spine.001")
for i in range(3):
    k0, k1 = i / 3, (i + 0.82) / 3
    loft(f"abdomen_ring_{i}", "spine.001", lerp(s1h, s1t, k0), lerp(s1h, s1t, k1),
         [(0, .118 - i * .004, .088, -.004), (.5, .126 - i * .004, .094, -.006), (1, .118, .088, -.004)],
         seg=24, mats=["shell2" if i == 1 else "shell"], bevel=0.003)
loft("abdomen_core", "spine.001", s1h - Vector((0, 0, 0.02)), s1t + Vector((0, 0, 0.02)),
     [(0, .09, .07, 0), (1, .09, .07, 0)], seg=16, mats=["frame"], subdiv=0)
# chest cuirass
c0, c1 = H("spine.002"), T("spine.003")
loft("cuirass", "spine.003", c0 - Vector((0, 0, 0.01)), c1 + Vector((0, 0, 0.0)),
     [(0, .135, .095, -.008), (.25, .168, .118, -.018), (.6, .19, .128, -.022), (.85, .175, .112, -.012), (1, .12, .085, 0)],
     seg=32, mats=["shell"], seams=(0.18, 0.72))
# V seam engraved on cuirass front (echoes NOCTURNE android emblem)
def strip(name, bone, pts, r=0.0055, m="seam"):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(M[m])
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True); bpy.ops.object.convert(target="MESH")
    PARTS.append((ob, bone)); return ob
cz0, cz1 = c0.z, c1.z
cuir = [o for o, _ in PARTS if o.name == "cuirass"][0]
dg = bpy.context.evaluated_depsgraph_get(); ce = cuir.evaluated_get(dg)
def surf(x, z, lift=0.003):
    ok, loc, nrm, _ = ce.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
    return tuple(loc - Vector((0, lift, 0))) if ok else (x, c0.y - 0.13, z)
vz_top, vz_bot = cz0 + (cz1 - cz0) * 0.80, cz0 + (cz1 - cz0) * 0.38
vpts = [surf(-0.105 + 0.105 * k / 6, vz_top + (vz_bot - vz_top) * k / 6) for k in range(7)] + \
       [surf(0.105 * k / 6, vz_bot + (vz_top - vz_bot) * k / 6) for k in range(1, 7)]
strip("chest_V_seam", "spine.003", vpts, r=0.0045)
strip("chest_keel", "spine.003", [surf(0, vz_bot - 0.01 - 0.12 * k / 5, 0.002) for k in range(6)], r=0.0035)
# collar cowl and cable bundles (chest -> back) for silhouette
loft("collar_cowl", "spine.004", lerp(c0, c1, 0.96) - Vector((0, 0, 0.01)), lerp(c0, c1, 0.96) + Vector((0, 0.0, 0.07)),
     [(0, .13, .095, .004), (.6, .095, .075, .01), (1, .075, .062, .012)], seg=28, mats=["shell2"], seams=(0.5,), caps=False)
for side, sx in (("L", 1), ("R", -1)):
    p0 = lerp(c0, c1, 0.9) + Vector((sx * 0.07, 0.07, 0.0))
    strip(f"cable_back.{side}", "spine.003", [tuple(p0), tuple(p0 + Vector((sx * 0.03, 0.06, -0.08))), tuple(p0 + Vector((sx * 0.02, 0.06, -0.2))), tuple(lerp(c0, c1, 0.55) + Vector((sx * 0.06, 0.145, 0)))], r=0.008, m="frame")
    hp = sp0 + Vector((sx * 0.16, 0.02, 0.07))
    loft(f"belt_pouch.{side}", "spine", hp, hp + Vector((0, 0, -0.08)), [(0, .028, .03, 0), (.5, .032, .034, 0), (1, .026, .028, 0)], seg=14, mats=["shell2"], front=Vector((sx, 0, 0)), seams=(0.3,))
# back power core with glow ring
bk = lerp(c0, c1, 0.55) + Vector((0, 0.115, 0))
loft("dorsal_core_housing", "spine.003", bk, bk + Vector((0, 0.06, 0)),
     [(0, .07, .07, 0), (.7, .064, .064, 0), (1, .05, .05, 0)], seg=24, mats=["frame"], front=Vector((0, 0, 1)), seams=(0.35,))
loft("dorsal_core_glow", "spine.003", bk + Vector((0, 0.056, 0)), bk + Vector((0, 0.07, 0)),
     [(0, .036, .036, 0), (1, .03, .03, 0)], seg=20, mats=["core"], front=Vector((0, 0, 1)), bevel=0, subdiv=1)
for i in range(5):  # dorsal spine ridge
    z = c0.z + 0.03 + i * 0.055
    loft(f"spine_ridge_{i}", "spine.002" if i < 2 else "spine.003", Vector((0, c0.y + 0.10, z)), Vector((0, c0.y + 0.10, z + 0.035)),
         [(0, .022, .03, 0), (.5, .026, .036, -.005), (1, .02, .028, 0)], seg=12, mats=["joint"], front=Vector((0, 1, 0)))
# neck segmented
n0, n1 = H("spine.004"), T("spine.005")
for i in range(4):
    k0 = i / 4; k1 = k0 + 0.2
    loft(f"neck_ring_{i}", "spine.004" if i < 2 else "spine.005", lerp(n0, n1, k0), lerp(n0, n1, k1),
         [(0, .052 - i * .004, .05 - i * .004, 0), (.5, .057 - i * .004, .055 - i * .004, 0), (1, .05 - i * .004, .048 - i * .004, 0)],
         seg=16, mats=["frame" if i % 2 else "joint"], bevel=0.002)
# head: helmet, face plate, visor, audio discs, antenna
h0, h1 = H("spine.006"), T("spine.006")
hh = lambda k: lerp(h0, h1, k)
loft("helmet", "spine.006", hh(0.0) + Vector((0, 0.012, 0)), hh(1.02) + Vector((0, 0.01, 0)),
     [(0, .055, .06, 0), (.12, .085, .09, -.004), (.45, .102, .112, -.006), (.75, .098, .108, -.004), (.93, .07, .075, 0), (1, .025, .03, 0)],
     seg=32, mats=["shell"], seams=(0.82,))
loft("face_plate", "spine.006", hh(0.08) + Vector((0, -0.03, 0)), hh(0.62) + Vector((0, -0.035, 0)),
     [(0, .055, .07, -.012), (.4, .078, .085, -.02), (1, .086, .09, -.016)], seg=28, mats=["shell2"], seams=(0.3,))
loft("visor_slit", "spine.006", hh(0.50) + Vector((0, -0.104, 0)), hh(0.57) + Vector((0, -0.104, 0)),
     [(0, .072, .042, 0), (1, .07, .042, 0)], seg=28, mats=["visor"], bevel=0.0015, subdiv=1)
for side, sx in (("L", 1), ("R", -1)):
    ec = hh(0.48) + Vector((sx * 0.100, 0.0, 0))
    loft(f"audio_disc.{side}", "spine.006", ec, ec + Vector((sx * 0.022, 0, 0)),
         [(0, .036, .036, 0), (.6, .032, .032, 0), (1, .02, .02, 0)], seg=20, mats=["joint"], front=Vector((0, 0, 1)), seams=(0.45,))
ant = hh(0.62) + Vector((0.112, 0.015, 0))
strip("antenna", "spine.006", [tuple(ant), tuple(ant + Vector((0.018, 0.03, 0.10))), tuple(ant + Vector((0.012, 0.055, 0.19)))], r=0.0035, m="frame")
loft("antenna_tip", "spine.006", ant + Vector((0.012, 0.055, 0.185)), ant + Vector((0.012, 0.055, 0.205)),
     [(0, .007, .007, 0), (.5, .010, .010, 0), (1, .006, .006, 0)], seg=10, mats=["core"], bevel=0)

for side, sx in (("L", 1), ("R", -1)):
    S = lambda n: f"{n}.{side}"
    # clavicle frame
    loft(S("clavicle"), S("shoulder"), H(S("shoulder")), T(S("shoulder")), [(0, .03, .03, 0), (1, .038, .036, 0)], seg=14, mats=["frame"])
    # pauldron: layered dome bands around upper arm head
    ua0, ua1 = H(S("upper_arm")), T(S("upper_arm"))
    ax = (ua1 - ua0).normalized()
    for i in range(3):
        a = ua0 - ax * (0.05 - i * 0.035); b = a + ax * 0.07
        loft(S(f"pauldron_{i}"), S("upper_arm"), a, b,
             [(0, .055 + i * .012, .062 + i * .012, 0), (.5, .088 - i * .004, .09 - i * .004, 0), (1, .074 - i * .006, .078 - i * .006, 0)],
             seg=24, mats=["shell" if i != 1 else "shell2"], front=Vector((0, 0, 1)), offset=Vector((0, 0, 0.018 - i * 0.008)))
    loft(S("upper_arm_frame"), S("upper_arm"), ua0, ua1, [(0, .042, .042, 0), (1, .036, .036, 0)], seg=16, mats=["frame"], subdiv=0)
    loft(S("upper_arm_shell"), S("upper_arm"), lerp(ua0, ua1, 0.28), lerp(ua0, ua1, 0.88),
         [(0, .052, .056, 0), (.5, .058, .060, 0), (1, .046, .05, 0)], seg=20, mats=["shell"], front=Vector((0, 0, 1)), seams=(0.55,))
    loft(S("elbow_joint"), S("forearm"), ua1 - ax * 0.035, ua1 + ax * 0.04,
         [(0, .028, .028, 0), (.5, .046, .046, 0), (1, .03, .03, 0)], seg=18, mats=["joint"], front=Vector((0, 0, 1)))
    fa0, fa1 = H(S("forearm")), T(S("forearm"))
    loft(S("forearm_frame"), S("forearm"), fa0, fa1, [(0, .034, .034, 0), (1, .026, .026, 0)], seg=14, mats=["frame"], subdiv=0)
    loft(S("forearm_shell"), S("forearm"), lerp(fa0, fa1, 0.12), lerp(fa0, fa1, 0.86),
         [(0, .046, .05, 0), (.35, .054, .056, .004), (1, .038, .04, 0)], seg=20, mats=["shell"], front=Vector((0, 0, 1)), seams=(0.3, 0.7))
    loft(S("wrist_cuff"), S("forearm"), lerp(fa0, fa1, 0.88), fa1 + (fa1 - fa0).normalized() * 0.012,
         [(0, .036, .036, 0), (1, .033, .033, 0)], seg=16, mats=["joint"])
    # hand: palm + phalanges on real finger bones
    hd0, hd1 = H(S("hand")), T(S("hand"))
    pc = [H(S(f"palm.0{i}")) for i in range(1, 5)] + [T(S(f"palm.0{i}")) for i in range(1, 5)]
    pa = sum(pc[:4], Vector()) / 4; pb = sum(pc[4:], Vector()) / 4
    loft(S("palm"), S("hand"), pa - (pb - pa) * 0.15, pb, [(0, .024, .036, 0), (.6, .022, .044, 0), (1, .018, .042, 0)],
         seg=16, mats=["frame"], front=Vector((0, 0, 1)), seams=(0.55,))
    loft(S("palm_plate"), S("hand"), lerp(pa, pb, 0.1) + Vector((0, 0, 0.012)), lerp(pa, pb, 0.8) + Vector((0, 0, 0.012)),
         [(0, .014, .032, 0), (1, .012, .036, 0)], seg=14, mats=["shell"], front=Vector((0, 0, 1)))
    for f in ["index", "middle", "ring", "pinky"]:
        for i in (1, 2, 3):
            n = S(f"f_{f}.0{i}"); r = (.0105, .0095, .0085)[i - 1] * (0.88 if f == "pinky" else 1)
            loft(n.replace("f_", "phal_"), n, H(n), T(n), [(0, r * 1.15, r * 1.15, 0), (.5, r, r, 0), (1, r * 1.05, r * 1.05, 0)],
                 seg=10, mats=["joint" if i == 1 else "frame"], bevel=0.001, subdiv=1)
    for i in (1, 2, 3):
        n = S(f"thumb.0{i}"); r = (.013, .011, .0095)[i - 1]
        loft(n.replace("thumb", "phal_thumb"), n, H(n), T(n), [(0, r * 1.1, r * 1.1, 0), (1, r, r, 0)], seg=10, mats=["frame"], bevel=0.001)
    # legs
    th0, th1 = H(S("thigh")), T(S("thigh"))
    loft(S("hip_joint"), S("thigh"), th0 + Vector((0, 0, 0.05)), th0 - Vector((0, 0, 0.05)), [(0, .05, .05, 0), (.5, .07, .07, 0), (1, .06, .06, 0)], seg=18, mats=["joint"])
    loft(S("thigh_frame"), S("thigh"), th0, th1, [(0, .065, .065, 0), (1, .05, .05, 0)], seg=16, mats=["frame"], subdiv=0)
    loft(S("thigh_shell"), S("thigh"), lerp(th0, th1, 0.1), lerp(th0, th1, 0.86),
         [(0, .078, .088, .004), (.4, .082, .092, .008), (1, .06, .066, .004)], seg=24, mats=["shell2"], seams=(0.35, 0.68))
    sh0, sh1 = H(S("shin")), T(S("shin"))
    loft(S("knee_cap"), S("shin"), sh0 - Vector((0, 0.0, -0.05)), sh0 - Vector((0, 0, 0.055)),
         [(0, .045, .04, -.018), (.5, .058, .056, -.03), (1, .044, .04, -.018)], seg=18, mats=["shell2"], seams=(0.5,))
    loft(S("knee_joint"), S("shin"), sh0 + Vector((0.045 * 0, 0, 0.03)), sh0 - Vector((0, 0, 0.03)), [(0, .05, .05, 0), (.5, .058, .058, 0), (1, .05, .05, 0)], seg=16, mats=["joint"])
    loft(S("shin_frame"), S("shin"), sh0, sh1, [(0, .046, .046, 0), (1, .036, .036, 0)], seg=14, mats=["frame"], subdiv=0)
    loft(S("shin_shell"), S("shin"), lerp(sh0, sh1, 0.12), lerp(sh0, sh1, 0.84),
         [(0, .058, .064, -.006), (.35, .064, .07, -.01), (1, .045, .05, -.004)], seg=22, mats=["shell2"], seams=(0.5,))
    loft(S("ankle_joint"), S("foot"), sh1 + Vector((0, 0, 0.03)), sh1 - Vector((0, 0, 0.03)), [(0, .034, .034, 0), (.5, .042, .042, 0), (1, .036, .036, 0)], seg=14, mats=["joint"])
    ft0, ft1 = H(S("foot")), T(S("foot")); to1 = T(S("toe"))
    heel = Vector((ft0.x, ft0.y + 0.055, 0.0))
    loft(S("boot"), S("foot"), heel + Vector((0, 0, 0.045)), ft1 + Vector((0, 0, 0.0)),
         [(0, .045, .05, 0), (.35, .05, .055, 0), (1, .046, .034, .006)], seg=20, mats=["frame"], front=Vector((0, 0, 1)), seams=(0.3,))
    loft(S("boot_upper"), S("foot"), heel + Vector((0, -0.01, 0.06)), ft0 + Vector((0, -0.01, 0.02)),
         [(0, .048, .05, 0), (1, .042, .044, 0)], seg=18, mats=["shell2"])
    loft(S("toe_cap"), S("toe"), ft1 + Vector((0, 0.005, 0)), to1 + Vector((0, -0.01, 0)),
         [(0, .046, .028, 0), (.7, .042, .022, 0), (1, .03, .012, 0)], seg=18, mats=["shell"], front=Vector((0, 0, 1)), offset=Vector((0, 0, -0.004)))

# ---------------------------------------------------------------- apply, bind rigidly, join
for ob, bone in PARTS:
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    vg = ob.vertex_groups.new(name=bone)
    vg.add(list(range(len(ob.data.vertices))), 1.0, "REPLACE")
report = [{"part": ob.name, "bone": bone, "verts": len(ob.data.vertices), "tris": sum(len(p.vertices) - 2 for p in ob.data.polygons)} for ob, bone in PARTS]
for o in bpy.context.selected_objects: o.select_set(False)
for ob, _ in PARTS: ob.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0][0]
bpy.ops.object.join()
body = bpy.context.object; body.name = "A017_body"; body.data.name = "A017_body_mesh"
# lift so lowest point touches ground z=0 (heel/toe contact)
minz = min(v.co.z for v in body.data.vertices)
body.data.transform(Matrix.Translation((0, 0, -minz)))
mod = body.modifiers.new("Armature", "ARMATURE"); mod.object = rig
body.parent = rig
# armature also lifted so bones align with mesh
rig.location.z = 0
bpy.ops.object.mode_set(mode="OBJECT")
for b in rig.data.bones: pass
if abs(minz) > 1e-6:
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for b in rig.data.edit_bones:
        b.head.z -= minz; b.tail.z -= minz
    bpy.ops.object.mode_set(mode="OBJECT")
tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
bb = [body.matrix_world @ Vector(c) for c in body.bound_box]
info = {"name": "A-017", "parts": len(report), "vertices": len(body.data.vertices), "triangles": tris,
        "bones": len(rig.data.bones), "height": max(v.z for v in bb), "width": max(v.x for v in bb) - min(v.x for v in bb),
        "materials": [m.name for m in body.data.materials], "ground_offset_applied": -minz,
        "geometry_sha256": hashlib.sha256(b"".join(v.co.to_tuple(5).__repr__().encode() for v in body.data.vertices)).hexdigest()}
import os; out_path = os.path.abspath(args.out); os.makedirs(os.path.dirname(out_path), exist_ok=True); args.out = out_path
bpy.ops.wm.save_as_mainfile(filepath=out_path)
json.dump({"model": info, "parts": report}, open(args.out.replace(".blend", "_report.json"), "w"), indent=1)
print("MODEL", json.dumps(info))
