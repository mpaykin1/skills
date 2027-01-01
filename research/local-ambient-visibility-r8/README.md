# Source-bound local ambient visibility (CPU bake)

Original independent Python/Blender method for near geometric visibility. It is not voxel-cone tracing, bounce lighting, dynamic AO, a GPU implementation, or a device FPS measurement. The authoring input supplies actual indexed geometry, unit-space normals, stable rigid group, per-group radius and an explicit protected-vertex boolean mask. Split moving groups so their relative motion cannot create stale cross-group bake shadows. Re-derive source coordinates and radius for each scene. No model parser or media are provided.

Run `blender -b --factory-startup --python-exit-code 1 --python test_visibility.py` using Blender 4.3.2. Fixture uses original simple flat/orthogonal planes. An isolated plane gets zero occlusion; nearby perpendicular wall affects one vertex; a protected point and distant points remain clear; separate moving group does not cast into the static group. Repeat exact; five malformed inputs fail closed. This is a real Blender BVH CPU query, not a renderer or full-game pass.

For a compatible physically based renderer, upload a normalized uint8 attribute in exact original vertex order, interpolate at the fragment, and attenuate only indirect diffuse after original AO handling. Keep direct light, source textures, materials, animation and geometry unchanged. Reject missing or mismatched source counts. Test baseline/OFF/ON/return at matched camera/pose/time; require native both orientations and exact source triangle counts. Do not claim a complete lighting or artistic gate from this local module.

Dependencies: Blender provided runtime (mathutils BVHTree, NumPy). No third-party shader source is copied. No owner assets, source coordinates, masks, private identifiers, or owner runtime are included.
