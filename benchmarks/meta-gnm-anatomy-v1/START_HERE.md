# META GNM anatomy pilot — verified CPU source route, optional

This is not an automatic game-character system and not a replacement renderer.
Run this isolated pipeline to produce deterministic fictional anatomical identities
from official Google GNM v4. Source code and model data are Apache-2.0; see
LICENSE-GNM and MODEL-CARD.md. No real person inputs, face recognition,
body-heat snow effect, phoneme alignment, or new authored locomotion used.

1. Python 3.12, pinned NumPy dependencies. Run `bash fetch-source.sh` in a
   writable isolated directory (downloads 132,564,539 bytes model data; verify
   actual model SHA-256). CPU backend only. No TensorFlow, CUDA or paid resource.
2. `generate.py` uses the actual upstream GNM API, not primitive geometry.
   Twenty independent head identities and twenty separate Body Preview identities;
   they are not matched pairs because the two identity spaces differ.
   The shared 383-dimensional expression controls transferred through actual
   source evaluation; three semantic static expressions are retained for one face.
3. Source topology, UDIMs and all nonzero deformation weights remain in recipe
   NPZs. Full Body helper metadata retains 88 joints and all six influences;
   **never** truncate to four or collapse 88 to 64 without a measured motion gate.
   Static knee-angle and pose diagnostics are not foot-contact or game animation
   approval. Body preview has no learned pose corrective network.
4. `build_atlas.py` produces standalone WebGL2 head atlas HQ and compact.
   Tap a face to inspect; drag to orbit, pinch/wheel to zoom; tap outside to return.
   First face can cycle three source expression endpoints by tapping the face.
   No menu. Technical clay-like skin materials; no artistic production hair,
   clothing or skin textures yet. Outer transparent cornea is omitted only in
   technical viewer; all source topology and 7 UDIMs preserved in source recipes.
5. Atlas Lithium: source topology shared; q16 positions bounded in meters,
   exact modulo-65536 shared identity and spatial residual, split byteplanes,
   gzip. Keep HQ unchanged and compare native captures; do not claim losslessness
   of f32→q16. Browser decoder restores integer coordinates exactly.
6. For a new game character: create original art/materials, build a real exportable
   skeleton including helper behavior and inverse bind matrices; check
   skin/morph deformation parity. Rig Motion retarget only explicitly licensed
   existing clips after exact rest/skeleton matching or true retargeting.
   Animation Quality: check 30Hz full-body contacts, self-intersections, neutral
   stance, transitions, no missing helper bone, all original clips and expressions.
   Compress only after quality acceptance; validate GLB, real frames and mobile.
   No invented movement if no suitable licensed clip exists. No exact lip sync.
7. This module is opt-in; no existing game, production model or approved art
   replaced. No claims of physical iPhone or Eldermere art parity.

## Observed proof
- 17,821 head vertices; 35,324 original triangles. 37,105 Body Preview
  vertices / 74,000 triangles. Independent identities have nonzero pairwise RMS.
- Exact original 88-joint weights: 13,060,960 dense bytes to 512,164 sparse
  bytes; all nonzero values recovered byte-identically. Static pose helper
  diagnostic differs by 0.367 mm at max from collapsed source: keep helpers.
- All 23 head states: max q16 displacement 3.914 micrometers. Residual transform
  recovers q16 integers exactly, not original f32. HQ 6,191,237 bytes, compact
  2,004,138 bytes (67.63% smaller). 16 actual paired frames, min SSIM 0.9999475
  and mask IoU 0.9999117. Four native offline runs, actual taps select/return;
  no JS/GL/HTTP errors. Physical iPhone not tested.
- The source atlas is a real anatomical technical test, not a finished hero
  material/rig/animation or a replacement for the existing games.
