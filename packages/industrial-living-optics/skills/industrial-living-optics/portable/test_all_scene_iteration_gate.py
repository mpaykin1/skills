"""Synthetic unit fixtures only: these are NOT real rendering/device evidence."""
import copy,hashlib,tempfile,unittest
from pathlib import Path
from all_scene_iteration_gate import validate, ROUTES, METRICS, MECHANISM_PLAN_STAGES
class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);p=self.root/"synthetic-fixture.txt";p.write_bytes(b"unit-test-only")
        d=hashlib.sha256(p.read_bytes()).hexdigest()
        self.d=d;self.r={"schema":1,"baseline_sha256":d,"candidate_sha256":d,"world_id":"w","previous_scene_ids":["courtyard","fight"],"new_scene_ids":["factory"],"scenes":[],"start_scene_id":"courtyard","connections":[],"evidence":{d:p.name},"runtime":{"mode":"visual_showcase","single_world":True,"visible_scene_selector":False,"visible_menu":False,"autostart":True,"autonomous_progress":True,"js_errors":0,"graphics_errors":0,"live_run_evidence":d},"audit":{k:{"status":"no_safe_gain","action_or_reason":"Synthetic fixture only","quality_preserved":True,"evidence":d} for k in ROUTES},"performance":{"matched_conditions":True,"before":{k:10 for k in METRICS},"after":{k:9 for k in METRICS},"evidence":d,"quality_preserved":True,"regression_review":True},"target_device":{"physical_required":True,"status":"confirmed_pass","evidence":d}}
        self.r["solid_geometry"]={"inventory_complete":True,"shared_world_transforms":True,"continuous_sweeps_verified":True,"unapproved_intersections":0,"negative_controls":1,"runtime_evidence":d}
        self.r["snow"]={"present":True,"inventory_evidence":d,"texture_forge_version":"synthetic fixture","texture_forge_source_sha256":d,"surface_families":5,"continuous_world_space":True,"visible_grid_or_repeat":False,"physical_relief_and_optics":True,"body_heat_simulation":False,"top_down_evidence":d,"closeup_evidence":d,"repeat_analysis_evidence":d,"mobile_regression_evidence":d}
        self.r["mechanism_houses"]={"present":True,"inventory_evidence":d,"scale_metric":"linear characteristic dimension in meters, relative to approved reference","scales":[1,5,20],"expected_mechanisms":5,"integrated_inside":5,"unique_forms":3,"moving_clearance_verified":True,"continuous_routes_verified":True,"new_concrete_enhancement":True,"enhancement_description":"synthetic fixture only","interior_exterior_evidence":d,"motion_clearance_evidence":d,"enhancement_evidence":d}
        self.r["neutral_stance"]={"present":True,"inventory_evidence":d,"all_actors_covered":True,"authored_modes_reviewed":True,"neutral_pose_samples":100,"max_supporting_knee_flex_deg":12,"max_any_knee_flex_deg":21,"grounded_feet_verified":True,"no_hyperextension":True,"intentional_crouch_run_sit_combat_preserved":True,"actual_joint_morph_pose_evidence":d,"nonneutral_evidence":d}
        self.r["windows_walls"]={"present":True,"inventory_evidence":d,"real_geometry_and_interior_depth":True,"frame_families":3,"lighting_states":3,"glazing_states":3,"wall_material_families":3,"curtain_applicable":True,"curtain_variants":3,"no_adjacent_visual_duplicates":True,"all_sides_top_checked":True,"concrete_enhancement":True,"top_side_closeup_evidence":d,"lighting_material_evidence":d,"enhancement_evidence":d}
        self.r["mechanism_appearance"]={"present":True,"inventory_evidence":d,"real_detail_geometry":True,"physically_correct_kinematics":True,"material_wear_families":4,"real_irregular_damage":True,"wear_families":6,"kinematic_clearance_preserved":True,"steam_applicable":True,"leaking_holes":1,"dry_holes":2,"steam_source_registered_to_actual_hole":True,"steam_motion_verified":True,"steam_evidence":d,"damage_geometry_evidence":d,"top_detail_readable":True,"all_sides_inspectable":True,"concrete_enhancement":True,"top_evidence":d,"closeup_evidence":d,"motion_evidence":d,"enhancement_evidence":d}
        self.r["mechanism_appearance"]["grime_markings_metals"]={"present":True,"inventory_evidence":d,"same_baseline_and_scale":True,"noncompounding_target":True,"baseline_source_sha256":d,"grime":{"metric":"matched surface m2","baseline":10,"actual":17,"evidence":d},"marks_metal_accents":{"metric":"matched explicit attached feature count","baseline":10,"actual":17,"evidence":d},"diegetic_worn_signs":True,"no_ui_labels":True,"metal_families":["copper","brass","aluminium"],"local_specular_preserved":True,"readable_lighting":True,"closeup_evidence":d}
        self.r["mechanism_appearance"]["approved_colossus_reference"]={"applicable":True,"inventory_evidence":d,"reference_sha256":d,"owner_approved_reference":True,"rounded_cast_casing_geometry":True,"large_physically_attached_stencils":True,"default_view_legibility":True,"actual_closeup_legibility":True,"varied_weathered_metals":True,"moving_clearance_verified":True,"selective_motivated_light":True,"not_a_billboard":True,"atlas_optimization":{"same_camera_and_quality":True,"one_renderer":True,"no_second_animation_loop":True,"textures_before":15,"textures_after":1,"atlas_pixels_before":153600,"atlas_pixels_after":131072,"draw_calls_before":150,"draw_calls_after":149},"default_frame_evidence":d,"closeup_frame_evidence":d,"other_sides_evidence":d,"surface_geometry_evidence":d,"moving_clearance_evidence":d,"atlas_runtime_evidence":d}
        q=self.root/"synthetic-after.txt";q.write_bytes(b"another unit-test-only fixture");n=hashlib.sha256(q.read_bytes()).hexdigest();self.r["evidence"][n]=q.name;self.r["candidate_sha256"]=n
        self.r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"]={"schema":"MECHANISM-PLAN-1","chosen_stage":"M01","next_stage":"M04","stage_status":{x:"in_progress" if x=="M01" else "not_started" for x in MECHANISM_PLAN_STAGES},"concrete_visual_change":"synthetic fixture change only","mechanism_ids":["pump"],"baseline_sha256":d,"candidate_sha256":n,"matched_camera_light_phase":True,"visual_improved":True,"accepted_features_preserved":True,"baseline_frame_evidence":d,"candidate_frame_evidence":n,"metric":{"name":"synthetic metric","unit":"m2","before":1,"after":2,"direction":"increase"},"metric_evidence":d,"motion_collision_evidence":d,"optimization_evidence":d,"progress_evidence":d}
        for i in ["courtyard","fight","factory"]:self.r["scenes"].append({"id":i,"world_id":"w","source_sha256":d,"native_rendered":True,"autonomous_animation_verified":True,"native_frame_evidence":d,"animation_evidence":d,"orientation_evidence":{"portrait":d,"landscape":d},"graphics_non_regression":True,"animation_non_regression":True,"comparison_evidence":d})
        for a,b in [("courtyard","fight"),("fight","factory")]:self.r["connections"].append({"a":a,"b":b,"continuous_geometry":True,"traversal_evidence":d})
    def tearDown(self):self.tmp.cleanup()
    def check(self,mutate):
        r=copy.deepcopy(self.r);mutate(r);self.assertTrue(validate(r,self.root))
    def test_valid_synthetic(self):self.assertEqual(validate(self.r,self.root),[])
    def test_missing_fight(self):self.check(lambda r:r["scenes"].pop(1))
    def test_wrong_world(self):self.check(lambda r:r["scenes"][1].update(world_id="another"))
    def test_disconnected(self):self.check(lambda r:r["connections"].pop())
    def test_menu(self):self.check(lambda r:r["runtime"].update(visible_menu=True))
    def test_scene_selector(self):self.check(lambda r:r["runtime"].update(visible_scene_selector=True))
    def test_gameplay_ui_allowed(self):
        self.r["runtime"].update(mode="playable",visible_menu=True);self.assertEqual(validate(self.r,self.root),[])
    def test_static(self):self.check(lambda r:r["scenes"][0].update(autonomous_animation_verified=False))
    def test_atlas_skipped(self):self.check(lambda r:r["audit"].pop("atlas"))
    def test_lithium_skipped(self):self.check(lambda r:r["audit"].pop("lithium"))
    def test_error_route_skipped(self):self.check(lambda r:r["audit"].pop("error_repair"))
    def test_animation_regression(self):self.check(lambda r:r["scenes"][0].update(animation_non_regression=False))
    def test_graphics_regression(self):self.check(lambda r:r["scenes"][0].update(graphics_non_regression=False))
    def test_quality_cost_unreviewed(self):self.check(lambda r:r["performance"].update(regression_review=False))
    def test_missing_real_measurement(self):self.check(lambda r:r["performance"]["after"].pop("frame_ms_p95"))
    def test_pending_phone(self):self.check(lambda r:r["target_device"].update(status="pending"))
    def test_physical_failure(self):self.check(lambda r:r["target_device"].update(status="failed"))
    def test_collision_through_house(self):self.check(lambda r:r["solid_geometry"].update(unapproved_intersections=1))
    def test_collision_sweep_missing(self):self.check(lambda r:r["solid_geometry"].update(continuous_sweeps_verified=False))
    def test_collider_transform_mismatch(self):self.check(lambda r:r["solid_geometry"].update(shared_world_transforms=False))
    def test_snow_grid(self):self.check(lambda r:r["snow"].update(visible_grid_or_repeat=True))
    def test_snow_missing_forge(self):self.check(lambda r:r["snow"].pop("texture_forge_version"))
    def test_snow_body_heat_forbidden(self):self.check(lambda r:r["snow"].update(body_heat_simulation=True))
    def test_houses_missing_tall_scale(self):self.check(lambda r:r["mechanism_houses"].update(scales=[1,2,3]))
    def test_external_mechanisms(self):self.check(lambda r:r["mechanism_houses"].update(integrated_inside=2))
    def test_machine_wall_clipping(self):self.check(lambda r:r["mechanism_houses"].update(moving_clearance_verified=False))
    def test_no_building_enhancement(self):self.check(lambda r:r["mechanism_houses"].update(new_concrete_enhancement=False))
    def test_half_crouch_both_legs(self):self.check(lambda r:r["neutral_stance"].update(max_supporting_knee_flex_deg=32,max_any_knee_flex_deg=45))
    def test_other_leg_bent(self):self.check(lambda r:r["neutral_stance"].update(max_supporting_knee_flex_deg=12,max_any_knee_flex_deg=35))
    def test_unchecked_npc(self):self.check(lambda r:r["neutral_stance"].update(all_actors_covered=False))
    def test_preserve_intentional_sitting(self):self.check(lambda r:r["neutral_stance"].update(intentional_crouch_run_sit_combat_preserved=False))
    def test_same_window_lights(self):self.check(lambda r:r["windows_walls"].update(lighting_states=1))
    def test_same_curtains(self):self.check(lambda r:r["windows_walls"].update(curtain_variants=1))
    def test_blank_walls(self):self.check(lambda r:r["windows_walls"].update(wall_material_families=1))
    def test_mechanism_top_blank(self):self.check(lambda r:r["mechanism_appearance"].update(top_detail_readable=False))
    def test_mechanism_fake_detail(self):self.check(lambda r:r["mechanism_appearance"].update(real_detail_geometry=False))
    def test_fake_rust_only(self):self.check(lambda r:r["mechanism_appearance"].update(real_irregular_damage=False))
    def test_damage_hits_motion(self):self.check(lambda r:r["mechanism_appearance"].update(kinematic_clearance_preserved=False))
    def test_steam_floating(self):self.check(lambda r:r["mechanism_appearance"].update(steam_source_registered_to_actual_hole=False))
    def test_all_holes_steam(self):self.check(lambda r:r["mechanism_appearance"].update(dry_holes=0))
    def test_grime_below_target(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"]["grime"].update(actual=16.9))
    def test_metal_marks_below_target(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"]["marks_metal_accents"].update(actual=16.9))
    def test_compounding_target(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"].update(noncompounding_target=False))
    def test_overlay_signs(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"].update(no_ui_labels=False))
    def test_missing_brass(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"].update(metal_families=["copper","aluminium"]))
    def test_grime_missing_evidence(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"]["grime"].pop("evidence"))
    def test_zero_baseline_undefined(self):self.check(lambda r:r["mechanism_appearance"]["grime_markings_metals"]["grime"].update(baseline=0,actual=2))
    def test_approved_reference_billboard(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"].update(not_a_billboard=False))
    def test_approved_default_sign_legibility(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"].update(default_view_legibility=False))
    def test_approved_round_body(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"].update(rounded_cast_casing_geometry=False))
    def test_approved_body_clearance(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"].update(moving_clearance_verified=False))
    def test_approved_invalid_atlas(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["atlas_optimization"].update(atlas_pixels_after=999999))
    def test_approved_no_real_frames(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"].pop("closeup_frame_evidence"))
    def test_plan_missing(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"].pop("plan_pass"))
    def test_plan_invalid_stage(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"].update(chosen_stage="M99"))
    def test_plan_missing_progress(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"]["stage_status"].pop("M14"))
    def test_plan_metric_no_gain(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"]["metric"].update(after=1))
    def test_plan_wrong_direction(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"]["metric"].update(direction="decrease"))
    def test_plan_unchanged_source(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"].update(candidate_sha256=r["baseline_sha256"]))
    def test_plan_reused_frame(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"].update(candidate_frame_evidence=self.d))
    def test_plan_no_visual_gain(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"].update(visual_improved=False))
    def test_plan_unjustified_acceptance(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"]["stage_status"].update(M01="accepted"))
    def test_plan_no_optimization_proof(self):self.check(lambda r:r["mechanism_appearance"]["approved_colossus_reference"]["plan_pass"].pop("optimization_evidence"))
    def test_evidence_tampered(self):
        (self.root/"synthetic-fixture.txt").write_bytes(b"altered")
        self.assertTrue(validate(self.r,self.root))
if __name__=="__main__":unittest.main()
