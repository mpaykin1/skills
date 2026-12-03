Open Mocap CPU source attribution
Official upstream: https://github.com/Larenju-Rai/open-mocap-blender
Reviewed pinned Git tree: 1ec7457dad228661cbd8a1d98163e8288d3f7db5
Upstream MIT copyright 2025 Larenju Rai. MIT LICENSE is bundled.
Upstream utils.py PoseTracking.detect_pose, 33 point tracking plus 7 centroids,
MathUtility.normalize_coordinates were adapted into vendor/open_mocap_cpu_pose.py
for a headless CPU workflow. Original full Blender add-on sources/videos are not
bundled; scripts/download_open_mocap.py can fetch the minimal pinned Python source.
No claim is made that Open Mocap supports modern Blender 4.5 as an add-on.
