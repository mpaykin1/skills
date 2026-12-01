"""NOCTURNE asset pipeline — step 3: render real full-pose RGBA sprites of every clip.

Run: python render_sprites.py -- --dirs 0,45,90,135,180,225,270,315 --res 148x180 --clips all --out out/frames
Camera: orthographic, same scale/pivot for every clip & direction (pivot = ground point under pelvis rest).
Visor/core emission follows the clip's 'visor' curve (shutdown/recovery/hit).
"""
import bpy, sys, json, os, math, time
import os as _os
PIPE_OUT = _os.environ.get("NOCTURNE_OUT", _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "out")); _os.makedirs(PIPE_OUT, exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import look
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = dict(zip(argv[::2], argv[1::2]))
dirs = [int(x) for x in opt.get("--dirs", "90,270").split(",")]
rw, rh = [int(x) for x in opt.get("--res", "148x180").split("x")]
out = opt.get("--out", PIPE_OUT + "/frames")
step = int(opt.get("--step", "1"))
samples = int(opt.get("--samples", "20"))
bpy.ops.wm.open_mainfile(filepath=PIPE_OUT + "/a017_anim.blend")
clips = json.load(open(PIPE_OUT + "/clips.json"))
want = list(clips) if opt.get("--clips", "all") == "all" else opt["--clips"].split(",")
rig = bpy.data.objects["A017_rig"]
for tr in rig.animation_data.nla_tracks: tr.mute = True
ORTHO = 2.55  # metres visible vertically: fits 1.95 m android + jump tuck + antenna
cam = look.setup(res=(rw, rh), ortho=ORTHO, samples=samples)
visor = bpy.data.materials["A017_visor_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
core = bpy.data.materials["A017_core_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
# camera target: frame centre at 1.0 m; ground pivot sits at a fixed pixel row for every frame
TZ = 1.05
meta = {"ortho": ORTHO, "res": [rw, rh], "pivot_px": [rw / 2, rh / 2 + TZ / ORTHO * rh], "px_per_m": rh / ORTHO, "dirs": dirs, "clips": {}}
t0 = time.time(); n = 0
for name in want:
    c = clips[name]
    rig.animation_data.action = bpy.data.actions[f"A017_{name}"]
    frames = list(range(1, c["frames"] + 1, step))
    meta["clips"][name] = {"frames": len(frames), "src_frames": frames}
    for d in dirs:
        look.aim(cam, d, target_z=TZ, elev=6)
        os.makedirs(f"{out}/{name}/d{d:03d}", exist_ok=True)
        for k, f in enumerate(frames):
            bpy.context.scene.frame_set(f)
            v = c["visor"][f - 1]
            visor.default_value = 7.0 * v; core.default_value = 4.0 * (0.25 + 0.75 * v)
            bpy.context.scene.render.filepath = f"{out}/{name}/d{d:03d}/{k:03d}.png"
            bpy.ops.render.render(write_still=True); n += 1
    print("RENDERED", name, len(frames) * len(dirs), round(time.time() - t0, 1), flush=True)
json.dump(meta, open(f"{out}/render_meta.json", "w"), indent=1)
print("TOTAL", n, round(time.time() - t0, 1))
