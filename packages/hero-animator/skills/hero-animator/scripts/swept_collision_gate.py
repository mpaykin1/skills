#!/usr/bin/env python3
"""Detect invisible collider mismatch, endpoint overlap, and swept AABB tunneling."""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path


def _vec3(value, label):
    if not isinstance(value, list) or len(value) != 3:
        raise ValueError(f"{label}: expected a 3D list")
    v = [float(x) for x in value]
    if not all(math.isfinite(x) for x in v):
        raise ValueError(f"{label}: values must be finite")
    return v


def _bounds(obj, label):
    b = obj.get("bounds")
    if not isinstance(b, dict):
        raise ValueError(f"{label}.bounds is required")
    lo, hi = _vec3(b.get("min"), f"{label}.bounds.min"), _vec3(b.get("max"), f"{label}.bounds.max")
    if any(lo[i] >= hi[i] for i in range(3)):
        raise ValueError(f"{label}: bounds must have positive extent")
    return lo, hi


def _volume(lo, hi):
    return math.prod(max(0.0, hi[i] - lo[i]) for i in range(3))


def _contains(outer, inner, tolerance=0.0):
    olo, ohi = outer
    ilo, ihi = inner
    return all(ilo[i] >= olo[i] - tolerance and ihi[i] <= ohi[i] + tolerance for i in range(3))


def _point_inside(p, bounds, eps=1e-8):
    lo, hi = bounds
    return all(lo[i] + eps < p[i] < hi[i] - eps for i in range(3))


def _segment_interval(a, b, bounds):
    lo, hi = bounds
    t0, t1 = 0.0, 1.0
    for axis in range(3):
        d = b[axis] - a[axis]
        if abs(d) < 1e-12:
            if a[axis] <= lo[axis] or a[axis] >= hi[axis]:
                return None
            continue
        x0 = (lo[axis] - a[axis]) / d
        x1 = (hi[axis] - a[axis]) / d
        enter, leave = min(x0, x1), max(x0, x1)
        t0, t1 = max(t0, enter), min(t1, leave)
        if t0 >= t1:
            return None
    return t0, t1


def _expanded(bounds, half):
    lo, hi = bounds
    return ([lo[i] - half[i] for i in range(3)], [hi[i] + half[i] for i in range(3)])


def _union_coverage(target, collider_bounds):
    """Exact union coverage for axis-aligned boxes using coordinate partitions."""
    lo, hi = target
    cuts = []
    for axis in range(3):
        values = {lo[axis], hi[axis]}
        for cb_lo, cb_hi in collider_bounds:
            values.update(v for v in (cb_lo[axis], cb_hi[axis]) if lo[axis] < v < hi[axis])
        cuts.append(sorted(values))
    covered = 0.0
    for ix in range(len(cuts[0]) - 1):
        for iy in range(len(cuts[1]) - 1):
            for iz in range(len(cuts[2]) - 1):
                a = [cuts[0][ix], cuts[1][iy], cuts[2][iz]]
                b = [cuts[0][ix + 1], cuts[1][iy + 1], cuts[2][iz + 1]]
                mid = [(a[k] + b[k]) * .5 for k in range(3)]
                if any(_point_inside(mid, cb, eps=-1e-10) for cb in collider_bounds):
                    covered += math.prod(b[k] - a[k] for k in range(3))
    return covered / _volume(lo, hi)


def check_vehicle_geometry(vehicle):
    """Validate vehicle envelope against bounds measured from its real model."""
    name = vehicle.get("id", "vehicle")
    visual = _bounds({"bounds": vehicle.get("visualBounds")}, f"{name}.visualBounds")
    shell = _bounds({"bounds": vehicle.get("bodyBounds")}, f"{name}.bodyBounds")
    collider = _bounds({"bounds": vehicle.get("colliderBounds")}, f"{name}.colliderBounds")
    tol = float(vehicle.get("boundsTolerance", .03))
    failures = []
    if tol < 0:
        raise ValueError(f"{name}.boundsTolerance must be non-negative")
    if not _contains(visual, shell, tol):
        failures.append("body mesh bounds exceed full vehicle visual bounds")
    if not _contains(shell, collider, tol):
        failures.append("vehicle collider extends beyond measured body mesh bounds")
    if not _contains(collider, shell, tol):
        failures.append("vehicle collider is undersized against measured body mesh bounds")
    wheels = vehicle.get("wheels")
    if not isinstance(wheels, list) or len(wheels) != 4:
        raise ValueError(f"{name}.wheels must contain four geometry-derived wheel records")
    roles = set()
    centers = {"front": [], "rear": []}
    for i, wheel in enumerate(wheels):
        role = (wheel.get("axle"), wheel.get("side"))
        if role in roles or role not in {(a, s) for a in ("front", "rear") for s in ("left", "right")}:
            failures.append(f"wheel {i} has duplicate or invalid axle/side role")
        roles.add(role)
        center = _vec3(wheel.get("center"), f"{name}.wheels[{i}].center")
        radius = float(wheel.get("radius"))
        if radius <= 0 or not math.isfinite(radius):
            raise ValueError(f"{name}.wheels[{i}].radius must be positive")
        wheel_box = ([center[0]-radius, center[1]-radius, center[2]-radius],
                     [center[0]+radius, center[1]+radius, center[2]+radius])
        if not _contains(visual, wheel_box, tol):
            failures.append(f"wheel {i} geometry lies outside measured vehicle visual bounds")
        if role[0] in centers:
            centers[role[0]].append((role[1], center))
    for axle in ("front", "rear"):
        pair = centers[axle]
        if len(pair) != 2 or {side for side, _ in pair} != {"left", "right"}:
            failures.append(f"{axle} axle lacks one left and one right wheel")
        elif abs(pair[0][1][0] - pair[1][1][0]) <= tol:
            failures.append(f"{axle} wheel track collapsed or swapped in measured model coordinates")
    if len(centers["front"]) == 2 and len(centers["rear"]) == 2:
        fz = sum(p[1][2] for p in centers["front"]) / 2
        rz = sum(p[1][2] for p in centers["rear"]) / 2
        if abs(fz-rz) <= tol:
            failures.append("front and rear axle centers overlap in model coordinates")
    return failures


def check_trace(doc):
    if doc.get("type") != "swept-collision-trace-v1":
        raise ValueError("type must be swept-collision-trace-v1")
    visuals, colliders, bodies = doc.get("visualSolids"), doc.get("colliders"), doc.get("bodies")
    if not all(isinstance(v, list) for v in (visuals, colliders, bodies)):
        raise ValueError("visualSolids, colliders, and bodies arrays are required")
    if not visuals or not bodies:
        raise ValueError("a collision gate needs visible solids and sampled moving bodies")
    if not any(v.get("requiresCollider") for v in visuals):
        raise ValueError("mark intended blocking visuals with requiresCollider and collisionBounds")
    tolerance = float(doc.get("visualBoundsTolerance", 0.03))
    min_coverage = float(doc.get("minCollisionCoverage", 0.85))
    if tolerance < 0 or not 0 < min_coverage <= 1:
        raise ValueError("invalid collider validation tolerances")

    visual_by_id, collider_data, failures = {}, [], []
    vehicles = doc.get("vehicles", [])
    if not isinstance(vehicles, list):
        raise ValueError("vehicles must be an array when vehicle geometry is supplied")
    for vehicle in vehicles:
        if not isinstance(vehicle, dict):
            raise ValueError("each vehicle geometry record must be an object")
        failures.extend(f"vehicle {vehicle.get('id','<unnamed>')}: {msg}" for msg in check_vehicle_geometry(vehicle))
    for i, visual in enumerate(visuals):
        if not isinstance(visual.get("id"), str) or visual["id"] in visual_by_id:
            raise ValueError(f"visualSolids[{i}] needs a unique string id")
        visible_bounds = _bounds(visual, f"visualSolids[{i}]")
        collision_bounds = _bounds({"bounds": visual.get("collisionBounds")}, f"visualSolids[{i}].collisionBounds") if visual.get("requiresCollider") else None
        if collision_bounds and not _contains(visible_bounds, collision_bounds, tolerance):
            failures.append(f"intended collision bounds for {visual['id']} extend beyond visible geometry")
        visual_by_id[visual["id"]] = (visible_bounds, collision_bounds, bool(visual.get("requiresCollider")))

    by_source = {key: [] for key in visual_by_id}
    for i, collider in enumerate(colliders):
        source = collider.get("sourceId")
        if source not in visual_by_id:
            failures.append(f"collider {collider.get('id', i)} has no visible source: {source!r}")
            continue
        cb = _bounds(collider, f"colliders[{i}]")
        visible, _, required = visual_by_id[source]
        if not required:
            failures.append(f"collider {collider.get('id', i)} is attached to non-solid visual {source}")
        if not _contains(visible, cb, tolerance):
            failures.append(f"collider {collider.get('id', i)} extends beyond visible solid {source}")
        by_source[source].append(cb)
        collider_data.append((collider.get("id", str(i)), cb))

    for source, (_, expected, required) in visual_by_id.items():
        if required and not by_source[source]:
            failures.append(f"visible solid {source} requires a collider but has none")
        elif required:
            coverage = _union_coverage(expected, by_source[source])
            if coverage < min_coverage:
                failures.append(f"colliders for {source} cover {coverage:.1%} of intended collision bounds; need {min_coverage:.1%}")

    steps_checked = 0
    for body in bodies:
        body_id = body.get("id", "<unnamed>")
        half = _vec3(body.get("halfExtents"), f"body {body_id}.halfExtents")
        if any(v < 0 for v in half):
            raise ValueError(f"body {body_id}: halfExtents must be non-negative")
        samples = body.get("samples")
        if not isinstance(samples, list) or len(samples) < 2:
            raise ValueError(f"body {body_id}: at least two post-physics samples are required")
        points = []
        for i, sample in enumerate(samples):
            t = float(sample["t"])
            p = _vec3(sample.get("position"), f"body {body_id} sample {i}.position")
            if i and t <= float(samples[i - 1]["t"]):
                raise ValueError(f"body {body_id}: sample times must be strictly increasing")
            points.append((t, p))
        for collider_id, cb in collider_data:
            swept_bounds = _expanded(cb, half)
            for i, ((_, a), (_, b)) in enumerate(zip(points, points[1:])):
                steps_checked += 1
                if _point_inside(a, swept_bounds):
                    failures.append(f"body {body_id} starts step {i} overlapping collider {collider_id}")
                    continue
                if _point_inside(b, swept_bounds):
                    failures.append(f"body {body_id} ends step {i} overlapping collider {collider_id}")
                    continue
                interval = _segment_interval(a, b, swept_bounds)
                if interval and interval[0] < 1.0 - 1e-7 and interval[1] - interval[0] > 1e-7:
                    failures.append(f"body {body_id} penetrates/tunnels through collider {collider_id} between samples {i} and {i+1}")
    return {"status": "FAIL" if failures else "PASS", "stepsChecked": steps_checked, "failures": failures}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace", type=Path)
    args = parser.parse_args()
    try:
        result = check_trace(json.loads(args.trace.read_text(encoding="utf-8")))
        print(json.dumps(result, indent=2))
        return 0 if result["status"] == "PASS" else 1
    except (OSError, json.JSONDecodeError, KeyError, TypeError, ValueError) as exc:
        print(json.dumps({"status": "BLOCKED", "reason": str(exc)}, indent=2))
        return 2


if __name__ == "__main__":
    sys.exit(main())
