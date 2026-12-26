#!/usr/bin/env python3
"""META read-only bridge to the pinned MIT Keyframe Coach Blender audit."""
import argparse
import contextlib
import hashlib
import importlib.util
import io
import json
import sys
from pathlib import Path

import bpy

UPSTREAM = "87a7111930880b7cf3ee1e5c5309173e801dd9e5"
EXPECTED_SHA256 = "fe826504d6b5e3b6a221b079285536e7a691a8909e42c944b7da7599fb2bcdd6"
VENDOR = (Path(__file__).resolve().parents[3] / "integrations" / "yoru-skillvault" / "vendor" / "keyframe-coach" / "scripts" / "audit.py")


def run(args):
    scene = bpy.context.scene
    obj = scene.objects.get(args.armature)
    if not obj or obj.type != "ARMATURE":
        raise ValueError("armature not found in current scene")
    ad = obj.animation_data
    if not ad or not ad.action:
        raise ValueError("no active action")
    if ad.action.name != args.action:
        raise ValueError("active action differs from requested action")
    if any(not t.mute and len(t.strips) for t in ad.nla_tracks):
        raise ValueError("active NLA tracks; isolate intended action in a working copy")
    if args.feet:
        if not args.confirm_origin_floor or args.travel is None:
            raise ValueError("feet require confirmed Z-up origin floor and explicit --travel")
        if obj.parent or obj.constraints:
            raise ValueError("feet audit requires unparented unconstrained armature object")
        if len(set(args.feet)) != len(args.feet) or any(n not in obj.pose.bones for n in args.feet):
            raise ValueError("feet must be unique existing bone names")
    if not VENDOR.is_file() or not (VENDOR.parent.parent / "LICENSE").is_file():
        raise ValueError("shared Keyframe Coach missing; use a complete META skills repository checkout")
    if hashlib.sha256(VENDOR.read_bytes()).hexdigest() != EXPECTED_SHA256:
        raise ValueError("pinned Keyframe Coach source hash mismatch")
    spec = importlib.util.spec_from_file_location("keyframe_coach_pinned", VENDOR)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    action, curves = module._fcurves(obj)
    if not curves:
        raise ValueError("no readable action curves")
    if args.feet:
        if any(not c.data_path.startswith('pose.bones[') for c in curves):
            raise ValueError("foot audit assumes static object transforms; isolate pose action")
        if any(p.animation_data and p.animation_data.drivers for p in [obj, obj.data]):
            raise ValueError("drivers may invalidate pinned foot assumptions")
        for mesh in scene.objects:
            if mesh.type == "MESH" and mesh.find_armature() == obj:
                if any(m.type not in {"ARMATURE"} and m.show_viewport for m in mesh.modifiers):
                    raise ValueError("foot audit requires unchanged skin vertex indices; use a clean evaluation copy")
    if action.frame_range[0] != int(action.frame_range[0]) or action.frame_range[1] != int(action.frame_range[1]):
        raise ValueError("pinned audit samples integer frame endpoints only")
    if action.frame_range[1] <= action.frame_range[0]:
        raise ValueError("action needs a nonzero frame range")
    frame, subframe = scene.frame_current, scene.frame_subframe
    capture = io.StringIO()
    try:
        with contextlib.redirect_stdout(capture):
            lines = module.audit(args.armature, engine="threejs", loop=args.clip == "loop",
                                 feet=args.feet, in_place=(args.travel == "in-place") if args.travel else None)
    finally:
        scene.frame_set(frame, subframe=subframe)
    if not isinstance(lines, list) or not lines:
        raise RuntimeError("upstream returned no audit")
    findings = [x for x in lines[1:] if not x.startswith(("FEET", "OVERLAP/TWINNING not checked", "No issues found"))]
    limitations = [x for x in lines[1:] if x.startswith(("FEET: not checked", "OVERLAP/TWINNING not checked"))]
    return {"schema": "meta.keyframe_coach.v1", "upstream_commit": UPSTREAM,
            "upstream_sha256": hashlib.sha256(VENDOR.read_bytes()).hexdigest(),
            "blender": bpy.app.version_string, "asset_id": args.asset_id,
            "armature": args.armature, "action": args.action, "clip": args.clip,
            "travel": args.travel, "feet": args.feet, "fps": scene.render.fps / scene.render.fps_base,
            "findings": findings, "limitations": limitations, "raw": lines,
            "status": "review_required" if findings or limitations else "no_reported_issues",
            "release_gate": "not_evaluated",
            "routes": {"repair": ["blender-model-animation-enhancer", "monster-anatomy-3d", "animation-quality"],
                       "export": ["gltf-quality-gate", "meta-hybrid-atlas-lithium"],
                       "gameplay": ["meta-game-precision-guard"]}}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--asset-id", required=True)
    p.add_argument("--armature", required=True)
    p.add_argument("--action", required=True)
    p.add_argument("--clip", choices=["loop", "once"], required=True)
    p.add_argument("--travel", choices=["in-place", "root-motion"])
    p.add_argument("--feet", nargs="+")
    p.add_argument("--confirm-origin-floor", action="store_true")
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    result = run(args)
    print("META_KEYFRAME_COACH_JSON=" + json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
