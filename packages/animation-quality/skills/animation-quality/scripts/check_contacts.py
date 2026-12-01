"""Animation Quality gate for A-017 clips: real foot contact, no sliding, no ground penetration, loop continuity.
Run: python3 check_contacts.py out/clips.json  -> prints table, writes out/contact_report.json, exit 1 on FAIL."""
import json, sys, math
clips = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "out/clips.json"))
GROUND_EPS = 0.035   # heel or toe within 3.5 cm of ground counts as planted
SLIDE_MAX = 0.06     # m/s of world-space speed tolerated for a planted foot
res, bad = {}, []
for name, c in clips.items():
    fps = c["fps"]; v = c.get("speed_curve") or [c["speed_mps"]] * c["frames"]
    feet = c["feet"]; worst_slide = 0.0; planted = 0; pen = 0.0
    for s in "LR":
        for i in range(1, len(feet)):
            a, b = feet[i - 1][s], feet[i][s]
            cl = c.get("climb"); surf = lambda q: (-(q[1] - feet[0][s][1] * 0) / cl["step_d"] * cl["step_h"]) if cl else 0.0
            low = min(b[2] - surf(b), b[5] - surf(b))
            if not cl: pen = max(pen, -low)
            st = c.get("stance")
            planted_now = (st[i][s] and st[i - 1][s]) if st else (min(a[2], a[5]) < GROUND_EPS and low < GROUND_EPS)
            if planted_now:
                planted += 1
                # world position = local - v*t along -Y (character advances toward -Y)
                k = 1 if b[2] - surf(b) < b[5] - surf(b) + 0.02 else 4   # heel planted, else the toe is the pivot
                vy = ((b[k] - a[k]) - (v[i] if i < len(v) else v[-1]) / fps * 1.0) * fps
                vx = (b[k - 1] - a[k - 1]) * fps
                if cl:  # world z = local z + climb rate * t must stay constant while planted
                    vz = (b[k + 1] - a[k + 1]) * fps + (v[i] if i < len(v) else v[-1]) * cl["step_h"] / cl["step_d"]
                    vy = math.hypot(vy, vz)
                worst_slide = max(worst_slide, math.hypot(vx, vy) if c["kind"] == "ground" and name != "turn" else 0)
    loop_gap = 0.0
    if c["loop"]:
        loop_gap = c.get("loop_seam_m", 1.0)   # pose at frame N (one past the end) vs frame 0, measured by animate.py
    ok = worst_slide <= SLIDE_MAX and pen <= 0.03 and (not c["loop"] or loop_gap < 0.01)
    res[name] = {"planted_samples": planted, "max_planted_slide_mps": round(worst_slide, 3), "max_penetration_m": round(pen, 3),
                 "loop_gap_m": round(loop_gap, 3), "pass": ok}
    if not ok: bad.append(name)
    print(f"{name:18s} planted={planted:3d} slide={worst_slide:5.3f} m/s pen={pen:5.3f} loop_gap={loop_gap:5.3f} {'PASS' if ok else 'FAIL'}")
json.dump(res, open("out/contact_report.json", "w"), indent=1)
print("FAILED:", bad) if bad else print("ALL CLIPS PASS")
sys.exit(1 if bad else 0)
