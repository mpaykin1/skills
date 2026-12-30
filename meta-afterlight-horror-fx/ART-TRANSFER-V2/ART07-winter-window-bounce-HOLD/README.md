# ART07 · local source window→sill→receiver lighting — HOLD

Second actual target, exact authorized WinterInfinity R10b SHA-256
22077a63ded08099fe7d0989dfbe128b8b8c820c981093250e210c489cefb4c2.
Rejected diagnostic SHA-256
7167d7c82d7b5bc6e77001cd0f073c36589e01334c18492a2bf315b3aeb1e70b.
1,702,582B (+4,944); **do not distribute as an improved game**.
Original mode, actual source geometry, instance transforms/buffers,
worker/planner, road/terrain and player controls unchanged.
Exact renderer patch reverses to original; all other source bytes match.

The authorized A02 donor custom wet-reflection method genuinely casts
both incident and reflected visibility rays against actual scene geometry.
Transfer only the principle: local clear source path → real reflector
→ real opaque receiver. No donor model or source world coordinates copied.
Lighting must remain physically plausible; no global recolor/exposure,
boost to pass, fake bloom, new primitive or road optics experiment.

## Verified reusable method and negative evidence
Extract actual existing indexed mesh and material roles from the authorized
source; source house14,592 triangles and28,252 unique source vertex indices.
Emitter radiance palette comes from source with stated mean source modulation,
reflector albedo from conservative source diffuse material bounds. Source
centroid Lambert form factors and finite-area denominator, full signed normal
facing, real triangle segment occlusion in both legs. Limit source local
radius, prune blocked paths, require all corners plus centroid and
reconcile shared vertex interpolation so partial shadow rays do not
silently light a blocked adjacent face. Uniform instance scaling preserves
form factors; nonuniform small y scaling is only an approximation in
radiometry, not full BRDF/GI. No dynamic occlusion beyond source house
geometry claimed.

Actual CPU first-leg1,544 tests,1,175 blocked,369 clear;208 actual
reflecting triangles. Second-leg7,390 tests,3,786 blocked,3,604 clear;
716 actual receiver-center checks,18 blocked;2,156 vertex-patch terms
pruned. 734 original receiver vertices remain,731 after quantization.
Direct component978 corner tests,418 blocked,560 clear,123 center checks,
191 terms pruned,219 vertices retained. Actual irradiance maximum
direct .256314, bounced .0156477 (before receiver source base color).
Source material is too dark to create meaningful visible final contrast
for this specific physically constrained path.

Independent final source/OFF12/12, source original mode2/2 and actual
reON12/12 pixel-identical in both orientations. Genuine house ray-target
touch, orbit, zoom, release and movement verified; actual camera matrices
and source path state exact. Asynchronous profile cache timing differed
and is not misreported as equality. Independent actual projected
direct/one-bounce masks8; zero changed pixels outside corresponding masks.
Direct landscape615 changed local pixels max2 RGB; portrait89 max1.
Reflected-only **two pixels max1 RGB total**, all other inspected frames
zero. Combined no pixel >=3 RGB. This is technically measurable but
not owner-quality visual improvement. No arbitrary intensity gain.

Normal native runs zero JS/HTTP/GL errors; strict WebGL Lint portrait
did not reach the source runtime QA global within90s. Cause unestablished,
landscape strict not run after that timeout. Mesa actual source shader
compile/link clean. Actual source renderer 21 draws/mode frame unchanged.
Sparse direct+indirect RGB8 atlas2,422B compressed transport,170,496B
texture, maximum quantization error .0004982/.00003066 irradiance.
Not a performance/iPhone claim. No promoted game.

## Reusable source-only algorithm
`local-bounce-bake.py` reads a private input directory containing:
- `source-mesh.bin`: little-endian FLOAT32 rows xyz, normal xyz, material ID.
- `source-index.bin`: little-endian UINT32 triangle indices.
- `source-config.json`: `localAnchor` xyz; `emissiveRadianceRGB`
  map of integer material ID to RGB; `reflectorDiffuseAlbedoRGB` map;
  `sourceMeanEmissiveModulation`; `receiverMaterials` integer IDs.
  Derive these from authorized actual source shader/materials rather than
  inventing an external visual match.
Run with Python/NumPy/SciPy. Outputs private direct/bounce coefficient arrays
and aggregate bake preview. On the actual authorized source, generalized
algorithm reproduced both original coefficient arrays and aggregate CPU
report byte-exact after removing target-specific data from code.
No original mesh, private config, renderer data, raw camera states, frames,
or diagnostic HTML in this public package. Exact authorized-source
reproduction and native private proofs are retained privately.

Fail closed: preserve original if direct+reflected path is technically
correct but final actual visual benefit is negligible. Choose a different
real motivated interaction or physically justified source surface; do not
boost brightness to pass and do not call invisible bounce "ART PASS".
ART07 NEEDS_REWORK; 6 scoped PASS/2 NEEDS_REWORK/92 PLAN_ONLY.
Original R10b retained, owner acceptance not requested for failed candidate,
85 A02 unchanged.
