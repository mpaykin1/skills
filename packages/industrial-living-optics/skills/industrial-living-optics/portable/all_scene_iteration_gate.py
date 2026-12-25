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
