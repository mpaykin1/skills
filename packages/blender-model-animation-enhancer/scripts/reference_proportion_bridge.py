#!/usr/bin/env python3
"""Read-only two-axis base-mesh reference gate using the shared Yoru vendor."""
import argparse
import hashlib
import importlib.util
import json
import math
import struct
import sys
from pathlib import Path

import bpy

VENDOR = Path(__file__).resolve().parents[3] / "integrations/yoru-skillvault/vendor/reference-modeling/scripts/silhouette_metrics.py"
PIN = "32661ee54510e16bf7f098ecc23b5816bb23ff90947d17bed50ba1fd6e504866"
SCHEMA = "meta.reference_base_mesh.v1"
MAX_BYTES = 256 * 1024 * 1024


def load_source(path):
    if bpy.data.filepath:
        raise ValueError("use a fresh Blender process --factory-startup for GLB")
    p = Path(path)
    if not p.is_file() or not 20 <= p.stat().st_size <= MAX_BYTES:
        raise ValueError("GLB missing or exceeds the supported size")
    with p.open("rb") as f:
        magic, version, total, n, kind = struct.unpack("<4sIIII", f.read(20))
        if magic != b"glTF" or version != 2 or total != p.stat().st_size or kind != 0x4E4F534A or not 0 < n <= min(total - 20, 16 * 1024 * 1024):
            raise ValueError("invalid or oversized GLB header")
        gltf = json.loads(f.read(n))
    if any(x in gltf.get("extensionsUsed", []) or x in gltf.get("extensionsRequired", [])
           for x in ("EXT_meshopt_compression", "KHR_draco_mesh_compression")):
        raise ValueError("compressed GLB must be independently decoded; never measure fallback geometry")
    if any("uri" in item for key in ("buffers", "images") for item in gltf.get(key, [])):
        raise ValueError("external/URI resources are not supported by this audit")
    mesh_names = [node.get("name") for node in gltf.get("nodes", []) if "mesh" in node]
    if not mesh_names or any(not isinstance(n, str) or not n for n in mesh_names) or len(set(mesh_names)) != len(mesh_names):
        raise ValueError("GLB mesh nodes need unique explicit names for identity mapping")
    sha = hashlib.sha256(p.read_bytes()).hexdigest()
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    result = bpy.ops.import_scene.gltf(filepath=str(p.resolve()))
    if "FINISHED" not in result:
        raise RuntimeError("GLB import did not finish")
    if hashlib.sha256(p.read_bytes()).hexdigest() != sha:
        raise RuntimeError("input changed during audit")
    if any(not bpy.context.scene.objects.get(n) or bpy.context.scene.objects[n].type != "MESH" for n in mesh_names):
        raise ValueError("imported mesh identities differ from GLB node names")
    return sha, sorted(mesh_names)


def measure(asset_id, names, source_sha=None):
    if not VENDOR.is_file() or not (VENDOR.parent.parent / "LICENSE").is_file():
        raise ValueError("shared reference-modeling source/license missing: use full checkout")
    if hashlib.sha256(VENDOR.read_bytes()).hexdigest() != PIN:
        raise ValueError("pinned reference-modeling source hash mismatch")
    spec = importlib.util.spec_from_file_location("meta_ref_vendor", VENDOR)
    vendor = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(vendor)
    scene = bpy.context.scene
    selected = names if names else sorted(o.name for o in scene.objects if o.type == "MESH")
    if not selected or len(set(selected)) != len(selected):
        raise ValueError("need unique mesh objects")
    bpy.context.view_layer.update()
    objects = {}
    for name in selected:
        o = scene.objects.get(name)
        if not o or o.type != "MESH":
            raise ValueError("mesh missing: " + name)
        m = vendor.silhouette_metrics(name)
        if "error" in m:
            raise ValueError(m["error"])
        for axis in ("x_range", "z_range"):
            bounds = m[axis]
            if len(bounds) != 2 or not all(math.isfinite(v) for v in bounds) or bounds[1] < bounds[0]:
                raise ValueError("invalid measured bounds: " + name)
        objects[name] = {k: m[k] for k in ("x_range", "z_range", "length_x", "height_z")}
    whole = {axis: [min(v[axis][0] for v in objects.values()), max(v[axis][1] for v in objects.values())]
             for axis in ("x_range", "z_range")}
    return {"schema": SCHEMA, "asset_id": asset_id, "source_sha256": source_sha,
            "vendor_sha256": PIN, "blender": bpy.app.version_string,
            "basis": "raw base vertices transformed by object matrix_world; X and Z only",
            "frame": scene.frame_current, "subframe": scene.frame_subframe,
            "units": "scene units; reference must use same units and axis/origin",
            "objects": objects, "whole": whole, "status": "measured_only",
            "release_gate": "not_evaluated"}


def compare(current, ref, tolerance):
    if not 0 < tolerance <= 0.10:
        raise ValueError("explicit tolerance must be >0 and <=0.10")
    for k in ("schema", "asset_id", "vendor_sha256", "basis", "units", "frame", "subframe"):
        if current[k] != ref.get(k):
            raise ValueError("incompatible reference field: " + k)
    if set(current["objects"]) != set(ref.get("objects", {})):
        raise ValueError("mesh identities differ; map explicitly outside this audit")
    findings = []
    for axis in ("x_range", "z_range"):
        lo, hi = ref["whole"][axis]
        if not all(math.isfinite(v) for v in (lo, hi)) or hi <= lo:
            raise ValueError("invalid reference aggregate range")
        scale = hi - lo
        for name in sorted(current["objects"]):
            a = current["objects"][name][axis]
            b = ref["objects"][name][axis]
            if len(b) != 2 or not all(math.isfinite(v) for v in b) or b[1] < b[0]:
                raise ValueError("invalid reference object range")
            span_ref = b[1] - b[0]
            size_error = abs((a[1] - a[0]) - span_ref) / max(span_ref, scale * 1e-6)
            pos_error = max(abs(a[0] - b[0]), abs(a[1] - b[1])) / scale
            if size_error > tolerance or pos_error > tolerance:
                findings.append({"object": name, "axis": axis, "span_error": size_error,
                                 "position_error": pos_error})
    current["reference_sha256"] = ref.get("source_sha256")
    current["tolerance"] = tolerance
    current["findings"] = findings
    current["status"] = "geometry_review_required" if findings else "two_axis_within_tolerance"
    return current


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--asset-id", required=True)
    p.add_argument("--glb", help="core self-contained GLB; omitting uses current .blend scene")
    p.add_argument("--mesh", nargs="+", help="exact source mesh names; required for .blend scenes")
    p.add_argument("--reference", type=Path)
    p.add_argument("--tolerance", type=float)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if (args.reference is None) != (args.tolerance is None):
        p.error("reference and tolerance must be provided together")
    if args.glb:
        source_sha, mesh_names = load_source(args.glb)
        if args.mesh and not set(args.mesh) <= set(mesh_names):
            raise ValueError("selection includes non-source GLB mesh objects")
        names = args.mesh or mesh_names
    else:
        source_sha = None
        if not args.mesh:
            p.error("existing .blend scenes require explicit --mesh names")
        names = args.mesh
    result = measure(args.asset_id, names, source_sha)
    if args.reference:
        if args.reference.stat().st_size > 4 * 1024 * 1024:
            raise ValueError("reference JSON too large")
        result = compare(result, json.loads(args.reference.read_text(encoding="utf-8")), args.tolerance)
    print("META_REFERENCE_JSON=" + json.dumps(result, ensure_ascii=False, allow_nan=False))
    if result["status"] == "geometry_review_required":
        raise SystemExit(3)


if __name__ == "__main__":
    main()
