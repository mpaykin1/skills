"""Fail-closed receipt validator for a complete visual-world iteration.

Validates coverage, continuous traversal, recorded optimization audits, quality
regression evidence and target-device acceptance. It does NOT render, measure
FPS, or infer physical-device success; evidence must come from real test runs.
"""
import argparse, hashlib, json
from pathlib import Path
from collections import deque
from math import isfinite

ROUTES = ("atlas", "lithium", "error_repair", "math_accuracy", "animation_quality")
METRICS = ("bytes", "draw_calls", "triangles", "frame_ms_p95", "memory_bytes")
ORIENTATIONS = ("portrait", "landscape")

def sha(s):
    return isinstance(s, str) and len(s) == 64 and all(c in "0123456789abcdef" for c in s)

def validate(r, evidence_root):
    errors = []
    root = Path(evidence_root).resolve()
    evidence = r.get("evidence", {})
    def require(ok, message):
        if not ok:
            errors.append(message)
        return ok
    def proof(key, label):
        if not require(sha(key), f"{label}: missing SHA-256 evidence"):
            return False
        rel = evidence.get(key)
        if not require(isinstance(rel, str) and rel, f"{label}: missing evidence file"):
            return False
        p = (root / rel).resolve()
        if not require(p.is_relative_to(root) and p.is_file(), f"{label}: file outside evidence root or absent"):
            return False
        h = hashlib.sha256(p.read_bytes()).hexdigest()
        return require(h == key, f"{label}: incorrect evidence hash")

    require(r.get("schema") == 1, "unsupported receipt schema")
    require(sha(r.get("baseline_sha256")) and sha(r.get("candidate_sha256")), "exact input/output hashes required")
    world = r.get("world_id")
    require(isinstance(world, str) and bool(world.strip()), "world ID required")
    previous = r.get("previous_scene_ids", [])
    added = r.get("new_scene_ids", [])
    expected = previous + added if isinstance(previous, list) and isinstance(added, list) else []
    require(expected and all(isinstance(x,str) and x for x in expected), "scene inventory must be explicit and non-empty")
    require(len(expected) == len(set(expected)), "duplicate inventory scene ID")
    scenes = r.get("scenes", [])
    ids = [s.get("id") for s in scenes]
    require(len(ids) == len(set(ids)), "duplicate integrated scene")
    require(set(ids) == set(expected), f"scene coverage mismatch; missing={sorted(set(expected)-set(ids))}; unexpected={sorted(set(ids)-set(expected))}")
    for s in scenes:
        sid = s.get("id")
        require(s.get("world_id") == world, f"{sid}: different world")
        require(sha(s.get("source_sha256")), f"{sid}: source identity missing")
        require(s.get("native_rendered") is True and s.get("autonomous_animation_verified") is True, f"{sid}: native render/autonomous animation not verified")
        proof(s.get("native_frame_evidence"), f"{sid}: actual frame")
        proof(s.get("animation_evidence"), f"{sid}: actual motion")
        for ori in ORIENTATIONS:
            proof((s.get("orientation_evidence") or {}).get(ori), f"{sid}: {ori}")
        for key in ("graphics_non_regression", "animation_non_regression"):
            require(s.get(key) is True, f"{sid}: {key} failed")
        proof(s.get("comparison_evidence"), f"{sid}: matched baseline/output quality")
    # All locations must be traversable continuously in a common world, not menu-switched.
    graph = {i: set() for i in ids}
    for e in r.get("connections", []):
        a,b=e.get("a"),e.get("b")
        if require(a in graph and b in graph and a != b, "invalid connection endpoints"):
            if require(e.get("continuous_geometry") is True, f"noncontinuous location connection {a}->{b}"):
                proof(e.get("traversal_evidence"), f"native traversal {a}->{b}")
                graph[a].add(b);graph[b].add(a)
    start = r.get("start_scene_id")
    if require(start in graph, "start scene absent"):
        seen={start};queue=deque([start])
        while queue:
            for nxt in graph[queue.popleft()]-seen:
                seen.add(nxt);queue.append(nxt)
        require(seen == set(ids), "world graph disconnected")
    runtime = r.get("runtime", {})
    require(runtime.get("single_world") is True and runtime.get("visible_scene_selector") is False, "world/scene-selector contract failed")
    require(runtime.get("mode") in ("visual_showcase","playable"), "runtime mode must be declared")
    if runtime.get("mode") == "visual_showcase":
        require(runtime.get("visible_menu") is False, "visual showcase contains a menu")
    require(runtime.get("autostart") is True and runtime.get("autonomous_progress") is True, "autonomous launch/motion failed")
    require(runtime.get("js_errors") == 0 and runtime.get("graphics_errors") == 0, "unresolved JS/graphics error")
    proof(runtime.get("live_run_evidence"), "actual whole-world run")
    # Audit *every* route at *every* pass; no silent omissions, even if no safe gain exists.
    audit=r.get("audit",{})
    for key in ROUTES:
        entry=audit.get(key,{})
        require(entry.get("status") in ("applied","no_safe_gain"), f"{key}: mandatory route not audited")
        require(isinstance(entry.get("action_or_reason"),str) and bool(entry["action_or_reason"].strip()), f"{key}: action or reason absent")
        require(entry.get("quality_preserved") is True, f"{key}: quality preservation unverified")
        proof(entry.get("evidence"), f"{key}: executed audit/measurement")
    perf=r.get("performance",{})
    require(perf.get("matched_conditions") is True, "performance comparison not matched")
    proof(perf.get("evidence"), "performance measurement")
    for k in METRICS:
        old=perf.get("before",{}).get(k);new=perf.get("after",{}).get(k)
        require(all(isinstance(v,(int,float)) and not isinstance(v,bool) and isfinite(v) and v>=0 for v in (old,new)), f"{k}: missing/invalid measurement")
    require(perf.get("quality_preserved") is True, "optimization quality regression")
    require(perf.get("regression_review") is True, "performance regressions not reviewed")
    # Physical contact/appearance audits must be explicit on every iteration, even if absent.
    solid=r.get("solid_geometry",{})
    require(solid.get("inventory_complete") is True, "solid object/collider inventory missing")
    require(solid.get("shared_world_transforms") is True, "visual and collider transforms disagree")
    require(solid.get("continuous_sweeps_verified") is True, "continuous actor/vehicle/mechanism sweeps not verified")
    require(solid.get("unapproved_intersections") == 0, "prohibited solid interpenetration detected")
    require(solid.get("negative_controls",0) >= 1, "missing collision regression negative control")
    proof(solid.get("runtime_evidence"), "actual collision sweep, contacts and geometry")
    snow=r.get("snow",{})
    require(snow.get("present") in (True,False), "snow applicability must be explicit")
    proof(snow.get("inventory_evidence"), "snow surface inventory")
    if snow.get("present") is True:
        require(isinstance(snow.get("texture_forge_version"),str) and bool(snow["texture_forge_version"]), "current Texture Forge version not recorded")
        require(sha(snow.get("texture_forge_source_sha256")), "Texture Forge exact source SHA-256 missing")
        require(snow.get("surface_families",0) >= 5, "insufficient materially distinct snow surface families")
        require(snow.get("continuous_world_space") is True and snow.get("visible_grid_or_repeat") is False, "snow shows tiling/grid/repetition")
        require(snow.get("physical_relief_and_optics") is True, "snow relief/optics unchecked")
        require(snow.get("body_heat_simulation") is False, "forbidden body-heat snow implementation")
        for k in ("top_down_evidence","closeup_evidence","repeat_analysis_evidence","mobile_regression_evidence"):
            proof(snow.get(k), "snow "+k)
    houses=r.get("mechanism_houses",{})
    require(houses.get("present") in (True,False), "mechanism-house applicability must be explicit")
    proof(houses.get("inventory_evidence"), "mechanism-house inventory")
    if houses.get("present") is True:
        require(isinstance(houses.get("scale_metric"),str) and bool(houses["scale_metric"].strip()), "house scale reference/units missing")
        scales=houses.get("scales",[])
        require(isinstance(scales,list) and len(scales)>=3 and all(isinstance(v,(int,float)) and not isinstance(v,bool) and isfinite(v) and .95<=v<=20.5 for v in scales) and min(scales)<=1.05 and max(scales)>=19, "house sizes must span original to approximately 20x under the declared metric")
        require(houses.get("expected_mechanisms",0)>0 and houses.get("integrated_inside") == houses.get("expected_mechanisms"), "not all mechanisms integrated inside actual structures")
        require(houses.get("unique_forms",0)>=3, "insufficient architectural variation")
        require(houses.get("moving_clearance_verified") is True and houses.get("continuous_routes_verified") is True, "machine/wall/route clearance not proven")
        require(houses.get("new_concrete_enhancement") is True and isinstance(houses.get("enhancement_description"),str) and bool(houses["enhancement_description"].strip()), "every applicable pass must improve the house/mechanism system")
        for k in ("interior_exterior_evidence","motion_clearance_evidence","enhancement_evidence"):
            proof(houses.get(k), "house mechanism "+k)
    # User's actual target is authoritative: do not certify a physically reported failure.
    target=r.get("target_device",{})
    require(target.get("physical_required") in (True,False), "target-device acceptance contract absent")
    if target.get("physical_required") is True:
        require(target.get("status") == "confirmed_pass", "physical device pending or failed; candidate only")
        proof(target.get("evidence"), "physical-device report")
    return errors

def main():
    p=argparse.ArgumentParser();p.add_argument("receipt",type=Path);p.add_argument("--evidence-root",type=Path,required=True);a=p.parse_args()
    try:
        errors=validate(json.loads(a.receipt.read_text()),a.evidence_root)
    except Exception as exc:
        errors=[f"malformed receipt: {exc}"]
    print(json.dumps({"status":"PASS_RECEIPT" if not errors else "HOLD","errors":errors},ensure_ascii=False,indent=2))
    return 1 if errors else 0
if __name__=="__main__": raise SystemExit(main())
