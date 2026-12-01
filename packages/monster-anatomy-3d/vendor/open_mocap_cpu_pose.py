"""CPU-only extraction of the Open Mocap body pose tracking algorithm.

Adapted from Larenju Rai's Open Mocap / utils.py at git commit
1ec7457dad228661cbd8a1d98163e8288d3f7db5 (MIT License, 2025).
The coordinate normalization, 33 MediaPipe landmarks and seven centroid
landmarks follow Open Mocap's original PoseTracking.detect_pose.
Blender-specific UI, live camera/timers, hand tracking and GUI are not bundled.
Requires cvzone and MediaPipe on CPU. No GPU, torch or CUDA.
"""
from __future__ import annotations

from dataclasses import dataclass
import math

PAIRS = ((23, 24), (11, 12), (18, 20), (17, 19), (7, 8), (9, 10), (1, 4))


def normalize(point, height, width):
    # The upstream Open Mocap MathUtility.normalize_coordinates convention.
    return ((point[0] - width / 2.0) / 100.0,
            (point[1] - height) / 100.0,
            point[2] / 400.0)


def flatten_landmarks(raw_landmarks, height, width):
    """Exactly 33 actual body points + 7 Open Mocap centroid points."""
    if len(raw_landmarks) < 33:
        return None
    points = []
    for row in raw_landmarks[:33]:
        # cvzone variants return xyz or [id, x, y, z]. Ignore optional id.
        if len(row) < 3:
            return None
        xyz = tuple(float(v) for v in row[-3:])
        if not all(math.isfinite(v) for v in xyz):
            return None
        points.append(xyz)
    for a, b in PAIRS:
        points.append(tuple((points[a][axis]+points[b][axis])/2.0 for axis in range(3)))
    flat = [v for point in points for v in normalize(point,height,width)]
    if len(flat) != 120 or not all(math.isfinite(v) for v in flat):
        return None
    return flat


class PoseTrackingCPU:
    """Open Mocap's cvzone/MediaPipe single-person tracker, GUI-free."""
    def __init__(self, detector=None):
        if detector is None:
            try:
                from cvzone.PoseModule import PoseDetector
            except ImportError as exc:
                raise RuntimeError('CPU pose tracker missing cvzone/mediapipe; install requirements-open-mocap-cpu.txt') from exc
            detector = PoseDetector()
        self.detector = detector

    def detect_pose(self, image):
        image = self.detector.findPose(image, draw=False)
        rows, bounding_box = self.detector.findPosition(image, draw=False)
        if not bounding_box:
            return None
        height, width = image.shape[:2]
        return flatten_landmarks(rows, height, width)
