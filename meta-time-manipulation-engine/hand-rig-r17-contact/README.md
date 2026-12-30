# R17 temporal hand correction and native contact gate

**HOLD — not a shipped gesture.** Time16 is the exact, verified prior game.
Both original CC BY 4.0 meshes and previous HQ/compact files are preserved.

Actual right-hand source geometry: 195,761 vertices / 347,492 triangles,
32 warm-started orientation-aware keys; 191 independently evaluated pose/idle
samples show zero newly degenerate faces, reference normal reversals, compressed
edges below 0.45 or AABB excursions. Minimum edge ratio 0.65248; the previous
16-key approach had minimum 0.18787. The real surface thumb/index vertex
gap moves 0.09220 to 0.08426 normalized (8.62% smaller), not a full pinch.
Peak edge stretch 1.87615 and newly intersecting nonadjacent source triangle
pairs mean the near-rigid garment/armor layers are **not** safe yet.

Run `audit-paired-bvh.py` with native Blender and paired equal-topology
sample buffers. Native BVHTree positive/negative fixtures prove that
the audit is not just overlapping AABBs. Same welded-vertex contacts are
excluded consistently and remaining pairs are compared by stable source triangle
indices. Dominant joint labels classify only unambiguous distinct digit face pairs.
Baseline already contains tens of thousands of contacts between layered source
geometry. No new unambiguous cross-digit pair in the four sampled phases does
not establish whole-hand collision safety; the new remaining pairs are blocking.
Use actual thickness/clearance and material-layer provenance to resolve them.
Do not ship a correction solely because face normals and edge counts improved.
