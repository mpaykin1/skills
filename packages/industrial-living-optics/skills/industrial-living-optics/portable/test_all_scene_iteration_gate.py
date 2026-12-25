"""Synthetic unit fixtures only: these are NOT real rendering/device evidence."""
import copy,hashlib,tempfile,unittest
from pathlib import Path
from all_scene_iteration_gate import validate, ROUTES, METRICS
class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);p=self.root/"synthetic-fixture.txt";p.write_bytes(b"unit-test-only")
        d=hashlib.sha256(p.read_bytes()).hexdigest()
        self.d=d;self.r={"schema":1,"baseline_sha256":d,"candidate_sha256":d,"world_id":"w","previous_scene_ids":["courtyard","fight"],"new_scene_ids":["factory"],"scenes":[],"start_scene_id":"courtyard","connections":[],"evidence":{d:p.name},"runtime":{"mode":"visual_showcase","single_world":True,"visible_scene_selector":False,"visible_menu":False,"autostart":True,"autonomous_progress":True,"js_errors":0,"graphics_errors":0,"live_run_evidence":d},"audit":{k:{"status":"no_safe_gain","action_or_reason":"Synthetic fixture only","quality_preserved":True,"evidence":d} for k in ROUTES},"performance":{"matched_conditions":True,"before":{k:10 for k in METRICS},"after":{k:9 for k in METRICS},"evidence":d,"quality_preserved":True,"regression_review":True},"target_device":{"physical_required":True,"status":"confirmed_pass","evidence":d}}
        self.r["solid_geometry"]={"inventory_complete":True,"shared_world_transforms":True,"continuous_sweeps_verified":True,"unapproved_intersections":0,"negative_controls":1,"runtime_evidence":d}
        self.r["snow"]={"present":True,"inventory_evidence":d,"texture_forge_version":"synthetic fixture","texture_forge_source_sha256":d,"surface_families":5,"continuous_world_space":True,"visible_grid_or_repeat":False,"physical_relief_and_optics":True,"body_heat_simulation":False,"top_down_evidence":d,"closeup_evidence":d,"repeat_analysis_evidence":d,"mobile_regression_evidence":d}
        self.r["mechanism_houses"]={"present":True,"inventory_evidence":d,"scale_metric":"linear characteristic dimension in meters, relative to approved reference","scales":[1,5,20],"expected_mechanisms":5,"integrated_inside":5,"unique_forms":3,"moving_clearance_verified":True,"continuous_routes_verified":True,"new_concrete_enhancement":True,"enhancement_description":"synthetic fixture only","interior_exterior_evidence":d,"motion_clearance_evidence":d,"enhancement_evidence":d}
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
    def test_evidence_tampered(self):
        (self.root/"synthetic-fixture.txt").write_bytes(b"altered")
        self.assertTrue(validate(self.r,self.root))
if __name__=="__main__":unittest.main()
