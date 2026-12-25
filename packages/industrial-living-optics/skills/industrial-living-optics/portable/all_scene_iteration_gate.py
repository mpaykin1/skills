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
MECHANISM_PLAN_STAGES = tuple(f"M{i:02}" for i in range(1,15))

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
    # Explicitly require source-derived standing-pose coverage even on an old mobile anchor.
    stance=r.get("neutral_stance",{})
    require(stance.get("present") in (True,False), "humanoid neutral-standing applicability absent")
    proof(stance.get("inventory_evidence"), "complete humanoid/pose inventory")
    if stance.get("present") is True:
        require(stance.get("all_actors_covered") is True and stance.get("authored_modes_reviewed") is True, "standing actor/mode coverage incomplete")
        require(isinstance(stance.get("neutral_pose_samples"),int) and stance["neutral_pose_samples"]>0,"no actual neutral pose samples")
        for k,limit in [("max_supporting_knee_flex_deg",15),("max_any_knee_flex_deg",25)]:
            v=stance.get(k)
            require(isinstance(v,(int,float)) and not isinstance(v,bool) and isfinite(v) and 0<=v<=limit,f"standing knee limit exceeded: {k}")
        require(stance.get("grounded_feet_verified") is True and stance.get("no_hyperextension") is True,"standing support/hyperextension unchecked")
        require(stance.get("intentional_crouch_run_sit_combat_preserved") is True,"authored nonneutral animation regression")
        proof(stance.get("actual_joint_morph_pose_evidence"), "neutral angles through actual rendered morph/interpolation")
        proof(stance.get("nonneutral_evidence"), "intentional action/pose regression")
    facades=r.get("windows_walls",{})
    require(facades.get("present") in (True,False),"window/wall applicability absent")
    proof(facades.get("inventory_evidence"),"facade window and wall inventory")
    if facades.get("present") is True:
        require(facades.get("real_geometry_and_interior_depth") is True,"window frames or walls are flat visual substitutes")
        for k in ("frame_families","lighting_states","glazing_states","wall_material_families"):
            require(isinstance(facades.get(k),int) and facades[k]>=3,f"insufficient variation: {k}")
        require(facades.get("curtain_applicable") in (True,False),"curtain applicability missing")
        if facades.get("curtain_applicable") is True:
            require(isinstance(facades.get("curtain_variants"),int) and facades["curtain_variants"]>=3,"curtain diversity missing")
        require(facades.get("no_adjacent_visual_duplicates") is True and facades.get("all_sides_top_checked") is True,"repeated or unverified facade sides")
        require(facades.get("concrete_enhancement") is True,"no facade/window improvement this applicable pass")
        for k in ("top_side_closeup_evidence","lighting_material_evidence","enhancement_evidence"):
            proof(facades.get(k),"facade "+k)
    mechanisms=r.get("mechanism_appearance",{})
    require(mechanisms.get("present") in (True,False),"mechanism appearance applicability absent")
    proof(mechanisms.get("inventory_evidence"),"mechanism inventory")
    if mechanisms.get("present") is True:
        require(mechanisms.get("real_detail_geometry") is True and mechanisms.get("physically_correct_kinematics") is True,"mechanism real geometry/kinematics absent")
        require(isinstance(mechanisms.get("material_wear_families"),int) and mechanisms["material_wear_families"]>=4,"insufficient rust/metal/paint/material variation")
        require(mechanisms.get("top_detail_readable") is True and mechanisms.get("all_sides_inspectable") is True,"mechanism overhead or all-side inspection inadequate")
        require(mechanisms.get("concrete_enhancement") is True,"no mechanism appearance enhancement this applicable pass")
        require(mechanisms.get("real_irregular_damage") is True and mechanisms.get("wear_families",0)>=6,"mechanisms lack genuine irregular wear")
        require(mechanisms.get("kinematic_clearance_preserved") is True,"damage interferes with moving/housed parts")
        require(mechanisms.get("steam_applicable") in (True,False),"steam leak applicability missing")
        if mechanisms.get("steam_applicable") is True:
            require(mechanisms.get("leaking_holes",0)>0 and mechanisms.get("dry_holes",0)>0,"wet and dry damage must be distinct")
            require(mechanisms.get("steam_source_registered_to_actual_hole") is True and mechanisms.get("steam_motion_verified") is True,"steam not attached to actual opening or not animated")
            proof(mechanisms.get("steam_evidence"),"actual localized illuminated leaking steam")
        weather=mechanisms.get("grime_markings_metals",{})
        require(weather.get("present") in (True,False),"industrial grime/sign/metal applicability missing")
        proof(weather.get("inventory_evidence"),"industrial surface applicability inventory")
        if weather.get("present") is True:
            require(weather.get("same_baseline_and_scale") is True and weather.get("noncompounding_target") is True,"grime baseline or fixed target invalid")
            require(sha(weather.get("baseline_source_sha256")),"exact prior source baseline absent")
            for key in ("grime","marks_metal_accents"):
                m=weather.get(key,{})
                base=m.get("baseline"); actual=m.get("actual")
                require(isinstance(m.get("metric"),str) and bool(m["metric"].strip()),"surface metric missing: "+key)
                valid=all(isinstance(v,(int,float)) and not isinstance(v,bool) and isfinite(v) and v>=0 for v in (base,actual))
                require(valid,"invalid measured values: "+key)
                if valid:
                    if base>0:
                        require(actual+1e-9>=1.70*base,"owner +70% fixed surface target not met: "+key)
                    else:
                        require(actual>0 and m.get("new_population_defined") is True,"zero baseline requires actual new population: "+key)
                proof(m.get("evidence"),"measured before/after "+key)
            require(weather.get("diegetic_worn_signs") is True and weather.get("no_ui_labels") is True,"markings must be worn and attached to actual surfaces")
            require(set(weather.get("metal_families",[])) >= {"copper","brass","aluminium"},"distinct copper/brass/aluminium missing")
            require(weather.get("local_specular_preserved") is True and weather.get("readable_lighting") is True,"surface variation washes out detail or lighting")
            proof(weather.get("closeup_evidence"),"actual grime, worn marks and local material response")
        reference=mechanisms.get("approved_colossus_reference",{})
        require(reference.get("applicable") in (True,False),"approved industrial visual reference applicability absent")
        proof(reference.get("inventory_evidence"),"applicable industrial reference inventory")
        if reference.get("applicable") is True:
            require(sha(reference.get("reference_sha256")) and reference.get("owner_approved_reference") is True,"approved reference source absent")
            for k in ("rounded_cast_casing_geometry","large_physically_attached_stencils","default_view_legibility","actual_closeup_legibility","varied_weathered_metals","moving_clearance_verified","selective_motivated_light","not_a_billboard"):
                require(reference.get(k) is True,"approved industrial reference criterion failed: "+k)
            opt=reference.get("atlas_optimization",{})
            require(opt.get("same_camera_and_quality") is True and opt.get("one_renderer") is True and opt.get("no_second_animation_loop") is True,"atlas comparison or protected rendering invalid")
            for k in ("textures","atlas_pixels","draw_calls"):
                before=opt.get(k+"_before");after=opt.get(k+"_after")
                valid=all(isinstance(v,int) and not isinstance(v,bool) and v>0 for v in (before,after))
                require(valid,"invalid actual atlas comparison: "+k)
                if valid:
                    require(after<=before or opt.get(k+"_increase_justified") is True,"unjustified atlas cost increase: "+k)
            plan=reference.get("plan_pass",{})
            require(plan.get("schema") == "MECHANISM-PLAN-1","mandatory iterative mechanism plan receipt absent")
            stage=plan.get("chosen_stage")
            require(stage in MECHANISM_PLAN_STAGES,"invalid mechanism plan stage")
            require(plan.get("next_stage") in MECHANISM_PLAN_STAGES,"next mechanism plan stage absent")
            stages=plan.get("stage_status",{})
            require(isinstance(stages,dict) and set(stages)==set(MECHANISM_PLAN_STAGES) and all(v in ("not_started","in_progress","blocked","accepted") for v in stages.values()),"full plan progress inventory absent")
            require(isinstance(plan.get("concrete_visual_change"),str) and len(plan["concrete_visual_change"].strip())>=12,"mechanism visual change absent")
            require(isinstance(plan.get("mechanism_ids"),list) and bool(plan["mechanism_ids"]) and all(isinstance(x,str) and x.strip() for x in plan["mechanism_ids"]),"affected mechanism IDs absent")
            require(plan.get("baseline_sha256")==r.get("baseline_sha256") and plan.get("candidate_sha256")==r.get("candidate_sha256") and plan.get("baseline_sha256")!=plan.get("candidate_sha256"),"plan source identity or changed source not proven")
            require(plan.get("matched_camera_light_phase") is True,"visual comparison conditions unmatched")
            require(plan.get("visual_improved") is True and plan.get("accepted_features_preserved") is True,"real visual improvement/nonregression absent")
            require(plan.get("baseline_frame_evidence")!=plan.get("candidate_frame_evidence"),"same frame cannot prove visual improvement")
            m=plan.get("metric",{})
            require(isinstance(m.get("name"),str) and bool(m["name"].strip()) and isinstance(m.get("unit"),str) and bool(m["unit"].strip()),"concrete before/after metric absent")
            before,after=m.get("before"),m.get("after")
            valid=all(isinstance(v,(int,float)) and not isinstance(v,bool) and isfinite(v) for v in (before,after))
            require(valid and ((m.get("direction")=="increase" and after>before) or (m.get("direction")=="decrease" and after<before)),"selected visual metric did not improve")
            if isinstance(stages,dict) and stage in MECHANISM_PLAN_STAGES and stages.get(stage)=="accepted":
                require(plan.get("stage_criteria_verified") is True,"plan stage accepted without actual criterion verification")
                proof(plan.get("stage_acceptance_evidence"),"chosen stage acceptance")
            for k in ("baseline_frame_evidence","candidate_frame_evidence","metric_evidence","motion_collision_evidence","optimization_evidence","progress_evidence"):
                proof(plan.get(k),"mechanism plan "+k)
            for k in ("default_frame_evidence","closeup_frame_evidence","other_sides_evidence","surface_geometry_evidence","moving_clearance_evidence","atlas_runtime_evidence"):
                proof(reference.get(k),"industrial approved reference "+k)
        proof(mechanisms.get("damage_geometry_evidence"),"close-up of actual dents, holes and worn edges")
        for k in ("top_evidence","closeup_evidence","motion_evidence","enhancement_evidence"):
            proof(mechanisms.get(k),"mechanisms "+k)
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
