"""Blender background adapter; read-only, explicit armature and foot bones."""
import argparse
import bpy
import json
import pathlib
import runpy
import sys

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--armature", required=True)
    p.add_argument("--feet", nargs="+", required=True)
    p.add_argument("--loop", choices=["yes","no"], required=True)
    p.add_argument("--motion", choices=["in-place","root"], required=True)
    a = p.parse_args(sys.argv[sys.argv.index("--")+1:])
    obj = bpy.data.objects.get(a.armature)
    if not obj or obj.type != "ARMATURE" or not obj.animation_data or not obj.animation_data.action:
        p.error("Active armature action required")
    if len(set(a.feet)) != len(a.feet) or any(n not in obj.pose.bones for n in a.feet):
        p.error("Specify unique existing foot bones")
    root = pathlib.Path(__file__).resolve().parents[4]
    upstream = root / "integrations/yoru-skillvault/vendor/keyframe-coach/scripts/audit.py"
    frame = bpy.context.scene.frame_current
    try:
        lines = runpy.run_path(str(upstream))["audit"](a.armature, engine="threejs", loop=a.loop=="yes", feet=a.feet, in_place=a.motion=="in-place")
    finally:
        bpy.context.scene.frame_set(frame)
    if not lines:
        raise RuntimeError("No audit output")
    print(json.dumps({"status":"diagnostic_only","armature":a.armature,"action":obj.animation_data.action.name,"findings":lines,"next":"Hero Animator solid-motion-guard and independent original/candidate parity"},ensure_ascii=False))
if __name__ == "__main__":
    main()
