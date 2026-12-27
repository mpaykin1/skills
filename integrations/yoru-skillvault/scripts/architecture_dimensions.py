#!/usr/bin/env python3
"""Capybala -> META Architecture Forge, planning only; no asset mutation."""
import argparse
import importlib.util
import json
import math
from pathlib import Path

VENDOR = Path(__file__).resolve().parents[1] / "vendor/capybala-object-anatomy/assets/proportions_lib.py"
spec = importlib.util.spec_from_file_location("yoru_proportions", VENDOR)
proportions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(proportions)


def positive(value):
    number = float(value)
    if not math.isfinite(number) or number <= 0:
        raise argparse.ArgumentTypeError("expected finite positive meters")
    return number


def nonnegative(value):
    number = float(value)
    if not math.isfinite(number) or number < 0:
        raise argparse.ArgumentTypeError("expected finite nonnegative meters")
    return number


def plan(args):
    width_needed = 2 * (args.player_radius + args.side_margin)
    height_needed = args.player_height + args.head_margin
    if not all(map(math.isfinite, (width_needed, height_needed))):
        raise ValueError("player clearance overflow")
    issues = []
    def check(actual, minimum, name):
        if actual < minimum - 1e-9:
            issues.append({"field": name, "actual_m": actual, "minimum_m": minimum})
    result = {"schema": "meta.architecture-dimensions/1", "units": "m",
              "source": "capybala-object-anatomy/proportions_lib.py",
              "kind": args.kind, "player_clearance": {"width_m": width_needed,
                 "height_m": height_needed}, "issues": issues}
    if args.kind == "stairs":
        if args.rise > 100:
            raise ValueError("single flight rise must be <= 100 m")
        p = proportions.stair_proportions(args.rise, width=args.width)
        n, riser, tread = p["num_steps"], p["riser_height"], p["tread_depth"]
        # n risers, n-1 actual treads; final contact is the external upper landing.
        run = (n - 1) * tread
        check(args.width, width_needed, "clear_width")
        check(args.headroom, height_needed, "clear_headroom")
        if riser > args.max_step + 1e-9:
            issues.append({"field": "riser", "actual_m": riser, "maximum_m": args.max_step})
        if run > args.available_run + 1e-9:
            issues.append({"field": "run", "actual_m": run, "maximum_m": args.available_run})
        result.update({"input_m": {"rise": args.rise, "clear_width": args.width,
                                  "available_run": args.available_run, "clear_headroom": args.headroom},
                       "proposed": {"risers": n, "riser_m": riser, "tread_m": tread,
                                    "clear_width_m": args.width, "run_m": run,
                                    "suggested_handrail_height_m": p["handrail_height"],
                                    "recommended_headroom_m": max(p["headroom"], height_needed)},
                       "axis": "Three.js local X right, Y up, +Z uphill",
                       "tread_contacts": [
                         {"x_min": -args.width/2, "x_max": args.width/2,
                          "y": (i+1)*riser, "z_min": i*tread, "z_max": (i+1)*tread}
                         for i in range(n-1)],
                       "upper_landing_entry": {"y": args.rise, "z": run},
                       "limitations": ["Straight new flight only; caller must supply landing geometry,",
                                       "verify full swept headroom and route with in-game collider."]})
    else:
        p = proportions.door_window_proportions(args.profile)
        width = args.clear_width if args.clear_width is not None else max(p["width"], width_needed)
        height = args.clear_height if args.clear_height is not None else max(p["height"], height_needed)
        check(width, width_needed, "clear_width")
        check(height, height_needed, "clear_height")
        result.update({"profile": args.profile, "proposed": {"clear_width_m": width,
                       "clear_height_m": height, "suggested_frame_thickness_m": p["frame_thickness"]},
                       "dimension_origin": {"clear_width_m": "provided" if args.clear_width is not None else "inferred",
                                            "clear_height_m": "provided" if args.clear_height is not None else "inferred"},
                       "limitations": ["Clear aperture, not outer frame dimensions.",
                                       "Caller must test doors in open state and with real collider."]})
    result["status"] = "blocked" if issues else "candidate"
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--player-height", type=positive, required=True)
    parser.add_argument("--player-radius", type=positive, required=True)
    parser.add_argument("--side-margin", type=nonnegative, required=True)
    parser.add_argument("--head-margin", type=nonnegative, required=True)
    sub = parser.add_subparsers(dest="kind", required=True)
    stairs = sub.add_parser("stairs")
    for name in ("rise", "width", "headroom", "available-run", "max-step"):
        stairs.add_argument("--"+name, type=positive, required=True)
    door = sub.add_parser("door")
    door.add_argument("--profile", choices=["interior_door", "exterior_door"], required=True)
    door.add_argument("--clear-width", type=positive)
    door.add_argument("--clear-height", type=positive)
    args = parser.parse_args()
    try:
        result = plan(args)
        print(json.dumps(result, indent=2, allow_nan=False))
    except (ValueError, OverflowError) as exc:
        parser.error(str(exc))
    return 2 if result["issues"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
