import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from runtime_motion_gate import check_trace
from swept_collision_gate import check_trace as check_collision


def motion_trace():
    times = [0, .25, .5, .75, 1.0]
    frames = [0, 3, 6, 1, 4]
    positions = [[0, 0, t * 1.5] for t in times]
    samples = []
    for i, (t, frame, pos) in enumerate(zip(times, frames, positions)):
        left_planted = i in (0, 1)
        right_planted = i in (2, 3, 4)
        samples.append({"t": t, "frame": frame, "position": pos, "contacts": {
            "left": {"planted": left_planted, "world": [0, 0, 0]},
            "right": {"planted": right_planted, "world": [0, 0, .75]},
        }})
    return {"type": "runtime-animation-trace-v1", "clip": {
        "fps": 12, "frameCount": 8, "referenceSpeed": 1.5, "strideLength": 1.0,
    }, "samples": samples}


def collision_trace(samples):
    return {"type": "swept-collision-trace-v1",
        "visualSolids": [{"id": "wall", "bounds": {"min": [-1, -1, -.5], "max": [1, 1, .5]},
                          "requiresCollider": True,
                          "collisionBounds": {"min": [-1, -1, -.5], "max": [1, 1, .5]}}],
        "colliders": [{"id": "wall-body", "sourceId": "wall",
                       "bounds": {"min": [-1, -1, -.5], "max": [1, 1, .5]}}],
        "bodies": [{"id": "player", "halfExtents": [.1, .1, .1], "samples": samples}]}


class RuntimeMotionTests(unittest.TestCase):
    def test_well_synchronized_motion_passes(self):
        self.assertEqual(check_trace(motion_trace())["status"], "PASS")

    def test_frozen_sprite_while_root_moves_fails(self):
        trace = motion_trace()
        for sample in trace["samples"]:
            sample["frame"] = 0
        self.assertTrue(check_trace(trace)["failures"])

    def test_planted_foot_skating_fails(self):
        trace = motion_trace()
        trace["samples"][1]["contacts"]["left"]["world"][2] = .2
        self.assertTrue(any("drift" in f for f in check_trace(trace)["failures"]))

    def test_sparse_trace_is_blocked(self):
        trace = motion_trace()
        trace["samples"] = [trace["samples"][0], trace["samples"][-1]]
        with self.assertRaisesRegex(ValueError, "at least 3"):
            check_trace(trace)


class SweptCollisionTests(unittest.TestCase):
    def test_stop_at_contact_boundary_passes(self):
        result = check_collision(collision_trace([
            {"t": 0, "position": [0, 0, 2]},
            {"t": 1, "position": [0, 0, .6]},
        ]))
        self.assertEqual(result["status"], "PASS", result)

    def test_fast_crossing_fails(self):
        result = check_collision(collision_trace([
            {"t": 0, "position": [0, 0, 2]},
            {"t": .01, "position": [0, 0, -2]},
        ]))
        self.assertTrue(any("tunnels" in f for f in result["failures"]))

    def test_endpoint_at_far_face_after_crossing_fails(self):
        result = check_collision(collision_trace([
            {"t": 0, "position": [0, 0, 2]},
            {"t": 1, "position": [0, 0, -.6]},
        ]))
        self.assertTrue(result["failures"])

    def test_ghost_collider_outside_visible_solid_fails(self):
        doc = collision_trace([{"t": 0, "position": [0, 0, 2]}, {"t": 1, "position": [0, 0, 2]}])
        doc["colliders"][0]["bounds"]["max"][0] = 1.5
        self.assertTrue(any("extends beyond visible" in f for f in check_collision(doc)["failures"]))

    def test_missing_collider_for_visible_solid_fails(self):
        doc = collision_trace([{"t": 0, "position": [0, 0, 2]}, {"t": 1, "position": [0, 0, 2]}])
        doc["colliders"] = []
        self.assertTrue(any("requires a collider" in f for f in check_collision(doc)["failures"]))

    def test_partial_collider_coverage_fails(self):
        doc = collision_trace([{"t": 0, "position": [0, 0, 2]}, {"t": 1, "position": [0, 0, 2]}])
        doc["colliders"][0]["bounds"]["max"][0] = 0
        self.assertTrue(any("cover" in f for f in check_collision(doc)["failures"]))

    def test_thin_authored_solid_coverage_is_measured(self):
        doc = collision_trace([{"t": 0, "position": [0, 0, 2]}, {"t": 1, "position": [0, 0, 2]}])
        doc["visualSolids"][0]["collisionBounds"]["min"][2] = -.01
        doc["visualSolids"][0]["collisionBounds"]["max"][2] = .01
        doc["colliders"][0]["bounds"]["min"][2] = -.01
        doc["colliders"][0]["bounds"]["max"][2] = .01
        self.assertEqual(check_collision(doc)["status"], "PASS")

    def test_empty_trace_is_blocked(self):
        with self.assertRaisesRegex(ValueError, "needs visible solids"):
            check_collision({"type": "swept-collision-trace-v1", "visualSolids": [], "colliders": [], "bodies": []})


if __name__ == "__main__":
    unittest.main()
