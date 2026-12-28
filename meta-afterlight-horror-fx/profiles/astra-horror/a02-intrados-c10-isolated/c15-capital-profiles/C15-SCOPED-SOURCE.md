# C15 — real differentiated weathered stone capital profiles (scoped candidate)

**HOLD, not a formal artistic criterion PASS.** Source-only standalone reversible geometry module,
no change to the exact combined game, no native or owner preview, no threshold widening.

Criterion C15 from the locked 85: «Сложные самостоятельные, по-разному состаренные секции колонн и
капителей, ступенчатый цоколь, трещины и глубина шва.» Required final macro and neutral views.

Exact parent of the current combined R18+R2+K4 source: d0205eb0e48e344c9b75012003ad96178c137526
(PR #416); immutable parent compact SHA256 b699331a426625e8ab2f3220853929bda6c31e8b0535760899923dadba161d38.
The already verified independent C10 source is enabled in this test: 42 wedges, module SHA256
0dc1b6e26df9185b3ab614f6cbc935c540ca4c891108e707c095831395d5e461.
This pass inherits the C10 branch exact head 4c5c1e5d48748a06a6692e47331a573feed7c475.

## Artistic observation and one bounded correction
The authorized owner reference SHA256 b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239
shows distinctly shaped, layered, deep capitals with concave necks and battered edges on the left,
rather than generic straight tiers, and a different worn right-hand pier. Existing left pier source
already has real irregular ashlar but its five stacked molding tiers are subdivided boxes with only
small positional jitter; right pier source has literal rectangular "chipped moulded pier band"
BoxGeometry. This pass recuts the exact existing broad tier of pier 2 and pier 3, and the lower
right upper neck tier, with three different physical profiles:
* pier 2: deep cyma with asymmetric directional age;
* pier 3: shallower, asymmetrically worn double bevel;
* right upper neck: separate worn scotia with tapered shoulders.

The original side rectilinear triangles are split on piecewise profile stations defined using the
original nominal grid; interpolants are actual barycentric points on the already distorted source
triangles, then displaced toward the solid interior. New normals are calculated from actual facets;
original material instance, all original vertex-attribute prefixes, every original cap index triplet,
physical top/bottom bearings, mesh IDs/transforms, and source metric UV/rest convention are retained.
No added boxes/decals, no new textures, no duplication of original meshes, no enlargement of solid.
Original side faces are replaced, not drawn over. Exact OFF restores the original geometry;
repeated ON returns to the same candidate.

The right stepped plinth and all vegetation are deliberately unchanged in this bounded pass. Earlier
ideas to modify the right plinth were deferred because its lower tier falls directly in existing SOL
moss/root contact region. The three chosen capitals lie above the conservative SOL growth region by
at least 3.221690944m; original hanging mounts select only actual arch/chord meshes, not changed
pier tiers. This does not replace final full animated geometry collision or water screen gates.

## Actual CPU proof, not a rendered image comparison
- 3 real selected source meshes, 108 -> 604 actual triangles. All closed, positive reduced
  volumes, zero open/nonmanifold/degenerate/wrong winding faces, each removed-triangle negative
  opens the volume. Independent Blender 4.3.2 BVH: zero non-adjacent self-pairs for all 604 triangles.
- 11,928 actual recut-triangle barycentric solid containment samples: 3,080 within original boundary
  tolerance, 8,848 interior, zero outside (each original donor tested at real negative outside and
  positive inside points). First attempted ray parity containment diagnostic was invalid on exact
  shared-box grazing edges; preserved explicitly as a diagnostic failure. The model was not changed
  to evade it, nor was the 20um numerical tolerance increased; signed closed-mesh solid-angle
  winding and actual nearest-triangle distance replace ambiguous tangent-ray parity.
- 3,060 actual side rays: maximum outward numerical discrepancy 0.02495um, max physical recess
  50.175 / 38.521 / 57.158 mm; 344 samples actually exposed on their complete original owner group,
  89 also first-hit-visible from the original hero camera (50 and 39 on the left; right capital is
  outside the hero view but remains genuinely visible locally). No claim pixel/light similarity.
- 1,734 actual vertical top/bottom bearing rays: zero difference, all original cap index triplets
  exact. Source and candidate real geometry clips are checked before final SOL and R2 water binding.
- Exact protection in same instance: all other actual mesh bytes, original material identity,
  original 42 C10 geometry contributions, roof/cables, 9 actual preview material sets, original light
  inventory and original L12 wet bounce path. 758 actual rain physical trajectories and all 8 anchors
  remain byte-exact. Route551 zero conservative AABB hits, same .842758707494253m center clearance;
  inherited .9m comfort target remains a FAIL (not repaired/reclassified).
- No browser used. Eight legacy frozen native masks have NOT been rerun, no claim of visual equivalence,
  full contact, iPhone performance, Atlas or final shipping runtime. The complete original source stays
  intact and the independent code is not integrated into a delivered game.

## Reproduction
Use exact prior C10 package and original combined source (source hashes in its exact-parent receipt).
Place capital-profile-source.mjs, audit-capital-profile-tail.part, build-c15-profile.py and the independent
Blender verifier beside C10's previous exact work files. In that directory:
1. python build-current-cpu.py  # previous C10 script, if exact test-current-combined.mjs absent
2. python build-c15-profile.py
3. node test-capital-profile.mjs
4. blender -b --factory-startup --python independent-capital-profile-self.py -- /tmp/c15-profile-exact-instances.json
The test writes exact actual instance, source geometry and prebatch guard receipts in /tmp. The published
geometry instance SHA256 is d6eec8b777e9d25620ad89c2e01ee3fd0b1b0240f5ac99cdb4d54a3000858ab2.
The prior diagnostics and raw reference image are not shipped. No owner photo or screenshot in this package.

Next: strict real current complete native OFF/ON/reON, same original and local macro/neutral cameras,
six-side/touch/return and all eight frozen masks, and the complete integrated SOL geometry contact/Q05.
Then assess C15 whole-column form, stepped plinth, actual stone cracks/seams and artistic match; don't
upgrade criterion solely for these three corrected existing capital tiers. Preserve all previous reserves.
