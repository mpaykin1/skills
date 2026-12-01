#!/usr/bin/env python3
"""Check real runtime sprite cadence, root speed, and planted-foot stability."""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path


def _vec3(value, label):
    if not isinstance(value, list) or len(value) != 3:
        raise ValueError(f"{label}: expected a 3D list")
    out = [float(x) for x in value]
    if not all(math.isfinite(x) for x in out):
        raise ValueError(f"{label}: values must be finite")
    return out


def _distance(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def check_trace(doc):
    if doc.get("type") != "runtime-animation-trace-v1":
        raise ValueError("type must be runtime-animation-trace-v1")
    clip = doc.get("clip")
    samples = doc.get("samples")
    if not isinstance(clip, dict) or not isinstance(samples, list) or len(samples) < 3:
        raise ValueError("clip metadata and at least 3 runtime samples are required")
    fps = float(clip["fps"])
    count = int(clip["frameCount"])
    ref_speed = float(clip["referenceSpeed"])
    stride = float(clip["strideLength"])
    if not (fps > 0 and count >= 2 and ref_speed > 0 and stride > 0):
        raise ValueError("fps, frameCount, referenceSpeed, and strideLength must be positive")
    cadence_tol = float(clip.get("maxCadenceErrorFrames", 1.25))
    speed_tol = float(clip.get("maxSpeedErrorRatio", 0.25))
    contact_tol = float(clip.get("maxContactDrift", 0.04))
    if min(cadence_tol, speed_tol, contact_tol) < 0:
        raise ValueError("tolerances must be non-negative")

    parsed = []
    for i, sample in enumerate(samples):
        if sample.get("paused", False):
            raise ValueError("trace includes a paused sample; capture one continuous active interval")
        t = float(sample["t"])
        frame = int(sample["frame"])
        if not math.isfinite(t) or frame < 0 or frame >= count:
            raise ValueError(f"sample {i}: invalid time or frame index")
        pos = _vec3(sample.get("position"), f"sample {i}.position")
        contacts = sample.get("contacts")
        if not isinstance(contacts, dict) or not contacts:
            raise ValueError(f"sample {i}: explicit foot contact telemetry is required")
        parsed.append((t, frame, pos, contacts))
        if i and t <= parsed[i - 1][0]:
            raise ValueError("sample times must be strictly increasing game time")

    duration = parsed[-1][0] - parsed[0][0]
    if duration <= 0:
        raise ValueError("trace duration must be positive")
    distance = sum(_distance(a[2], b[2]) for a, b in zip(parsed, parsed[1:]))
    mean_speed = distance / duration
    phase_frames = 0
    for a, b in zip(parsed, parsed[1:]):
        dt = b[0] - a[0]
        # Sampling must be frequent enough to disambiguate wraparound and frame skips.
        if dt * fps * max(mean_speed / ref_speed, 1e-6) >= count / 2:
            raise ValueError("sampling interval is too sparse to resolve animation phase")
        phase_frames += (b[1] - a[1]) % count

    expected_frames = duration * fps * mean_speed / ref_speed
    cadence_error = abs(phase_frames - expected_frames)
    measured_anim_speed = (phase_frames / count * stride) / duration
    speed_error = abs(measured_anim_speed - mean_speed) / max(mean_speed, 1e-9)

    planted_drift = 0.0
    planted_pairs = 0
    for a, b in zip(parsed, parsed[1:]):
        for foot, old in a[3].items():
            new = b[3].get(foot)
            if not isinstance(old, dict) or not isinstance(new, dict):
                raise ValueError(f"contact data for {foot!r} must be an object")
            if old.get("planted") and new.get("planted"):
                drift = _distance(_vec3(old.get("world"), f"{foot}.world"),
                                  _vec3(new.get("world"), f"{foot}.world"))
                planted_drift = max(planted_drift, drift)
                planted_pairs += 1

    failures = []
    if phase_frames == 0 and distance > 1e-6:
        failures.append("sprite frame phase froze while the root moved")
    if cadence_error > cadence_tol:
        failures.append(f"cadence error {cadence_error:.3f} frames exceeds {cadence_tol:.3f}")
    if mean_speed > 1e-6 and speed_error > speed_tol:
        failures.append(f"animation-derived speed error {speed_error:.1%} exceeds {speed_tol:.1%}")
    if planted_pairs == 0:
        failures.append("no consecutive planted-foot samples were observed")
    if planted_drift > contact_tol:
        failures.append(f"planted-foot drift {planted_drift:.4f} exceeds {contact_tol:.4f}")
    return {
        "status": "FAIL" if failures else "PASS",
        "duration": duration,
        "rootDistance": distance,
        "meanRootSpeed": mean_speed,
        "observedFrameAdvance": phase_frames,
        "expectedFrameAdvance": expected_frames,
        "cadenceErrorFrames": cadence_error,
        "animationDerivedSpeed": measured_anim_speed,
        "speedErrorRatio": speed_error,
        "plantedFootPairs": planted_pairs,
        "maxPlantedFootDrift": planted_drift,
        "failures": failures,
    }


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
