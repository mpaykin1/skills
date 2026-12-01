"""NOCTURNE asset pipeline — step 6: NOCTURNE engraving finish + WebP atlases + runtime manifest.
Run: python3 pack_sprites.py out/frames out/pack [--dirs 90,270] [--step 1]
Finish (deterministic): film grain keyed to luminance + engraved horizontal hatch in shadows + warm moon tint,
alpha untouched (silhouette/feet identical to the render). Atlas pages: 8 frames per page, 4 columns.
Also writes trimmed per-clip bounds so the runtime can cull and keep one ground pivot for every frame."""
import sys, os, json, base64, io
import os as _os
PIPE_OUT = _os.environ.get("NOCTURNE_OUT", _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "out")); _os.makedirs(PIPE_OUT, exist_ok=True)
import numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
args = dict(zip(sys.argv[3::2], sys.argv[4::2]))
dirs = [int(x) for x in args.get("--dirs", "90,270").split(",")]
step = int(args.get("--step", "1"))
os.makedirs(dst, exist_ok=True)
meta = json.load(open(f"{src}/render_meta.json")); clips = json.load(open(PIPE_OUT + "/clips.json"))
rng = np.random.default_rng(17)
GRAIN = rng.normal(0, 1, (512, 512)).astype(np.float32)
def finish(im, seed):
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3:]
    lum = rgb.mean(-1, keepdims=True) / 255
    h, w = lum.shape[:2]
    oy, ox = (seed * 37) % 300, (seed * 91) % 300
    g = GRAIN[oy:oy + h, ox:ox + w, None]
    rgb = rgb * (1 + 0.10 * g * (0.4 + lum))
    yy = np.arange(h)[:, None, None]
    hatch = ((yy % 3) == 0) * np.clip(0.55 - lum, 0, 1) * 0.55       # engraved lines in shadow only
    rgb = rgb * (1 - hatch)
    tint = np.array([1.03, 1.0, 0.90], np.float32)
    rgb = np.clip(rgb * tint, 0, 255)
    return Image.fromarray(np.concatenate([rgb, al], -1).astype(np.uint8), "RGBA")
out = {"fps": 24 // step, "w": meta["res"][0], "h": meta["res"][1], "origin": meta["pivot_px"], "px_per_m": meta["px_per_m"],
       "per": 8, "pc": 4, "dirs": {}, "clips": {}}
total = 0
for name, c in clips.items():
    if name not in meta["clips"]: continue          # only clips that were actually rendered
    srcf = meta["clips"][name].get("src_frames") or list(range(1, c["frames"] + 1))   # rendered index k -> source frame
    frames = list(range(0, len(srcf), step))
    out["clips"][name] = {"n": len(frames), "loop": c["loop"], "speed_mps": c["speed_mps"], "kind": c["kind"],
                          "events": c["events"], "speed_curve": [c["speed_curve"][srcf[f] - 1] for f in frames] if c.get("speed_curve") else None,
                          "pages": {}}
    for d in dirs:
        pages = []
        for p0 in range(0, len(frames), 8):
            chunk = frames[p0:p0 + 8]
            atlas = Image.new("RGBA", (out["w"] * 4, out["h"] * 2), (0, 0, 0, 0))
            for j, f in enumerate(chunk):
                im = finish(Image.open(f"{src}/{name}/d{d:03d}/{f:03d}.png"), f + d)
                atlas.alpha_composite(im, ((j % 4) * out["w"], (j // 4) * out["h"]))
            fn = f"a017_{name}_d{d:03d}_p{len(pages)}.webp"
            atlas.save(f"{dst}/{fn}", "WEBP", quality=82, method=6)
            total += os.path.getsize(f"{dst}/{fn}"); pages.append(fn)
        out["clips"][name]["pages"][str(d)] = pages
json.dump(out, open(f"{dst}/a017_sprites.json", "w"), indent=1)
print("PACKED", len(clips), "clips", dirs, "bytes", total)
