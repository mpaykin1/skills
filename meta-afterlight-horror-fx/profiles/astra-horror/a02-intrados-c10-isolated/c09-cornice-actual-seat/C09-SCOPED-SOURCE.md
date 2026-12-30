# C09 — actual arcade structural audit and one real cornice seat repair

**CPU_SCOPED_ONLY; formal C09 remains NEEDS_REWORK.** The architecture is already genuinely
3D and open at its main structure; the artwork does not yet match the owner reference. This
bounded pass fixes one measured floating structural defect, not a visible-art redesign.
No owner screenshot, no game release, no native or complete old8/Q05 claim.

Locked C09: «Массивная настоящая аркада: отдельные проёмы, толщина, глубина сводов,
ступенчатые профили, капители, основания, карнизы.» Required final neutral and macro.
Exact authorized owner reference SHA256 b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239.
Exact prior combined R18+R2+K4 source (immutable source parent
d0205eb0e48e344c9b75012003ad96178c137526 #416) with C10+C15+C30 enabled together.
No raw reference media stored.

## Actual source structure versus visual problem
Actual source ray audit of the five separate arcades and their adjacent original piers:
- 1,105/1,105 interior aperture rays clear, 99/99 actual stone radial-ring rays blocked by
  original structural geometry. Existing openings are real independent closed stone construction,
  not black textured holes. In full hero scene other actual scene props can occlude openings:
  the first bay centre test ray hits the existing kiosk roof seam, so this is not proof that
  all apertures are visible from the current artistic composition.
- 99 original structural wedge axial rays give actual stone depth .995152–1.026000m.
  Source has independent front/rear moldings, genuine masonry spandrels, piers, stepped base
  and capital groups, plus the prior C10 longitudinal inner joint source and C15 neck details.
  Do not add redundant arches or broad new proportions to compensate the dark/inadequate hero.
- All 15 existing upper entablature band geometries inspected with actual backing rays and
  direct world triangle-pair tests. Their front median projection depths remain very close
  (.529–.543m relative arch axial plane), so a stronger differentiated outward stepped profile
  is still a future artistic issue; this patch does not alter front silhouettes.
- **Actual objective structural defect**: upper 5.935m cornice bay4, original
  "weathered ashlar" ordinal2 at arch-local y9.04,z.43, is detached from the real stone backing:
  zero/63 backing overlap rays, 63 positive gaps (finite .001467–.022449m), zero actual contact
  pairs over 137 potential triangle tests. This is an original floating stone element, not a
  mere color mismatch. The upper bay3 also shows only inherited steel contacts and no actual
  stone support in this audit; it remains explicitly uncorrected, as do other older joins.

## Actual one-mesh correction
The same original bay4 cornice receives two integral rear bearing tongues, not separate
overlapping supports. Each grows from a bounded rectangle lying on one actual old rear triangle,
with exact metric interpolation of its original source face, a stepped underside, and finite
flat bearing area on the actual existing spandrel top (arch-local y9.0, world y9.5).
All points in the new extension over the host are at/above this real top plane, not through
the underlying stone. The original outer perimeter, front/facing triangles, all original
unselected index triplets, actual material identity, original vertex-attribute prefixes and
original world transform remain intact. New source metric UV/rest and normals regenerated
only for actual added geometry. No new texture, light, tint, water, arbitrary backdrop or
extra mesh. This is geometric contact proof, not structural engineering analysis.

Actual original 48 triangles -> 96 triangles in same closed positive-volume solid, 36 actual
new tongue triangles. Original volume .18316475 -> .19188338m3. All closed/winding/Euler2,
zero degenerates/nonmanifold/open edges; removed-face negative opens volume. Source attributes
prefix exact; max metric rest error .879um. Independent Blender 4.3.2 zero-epsilon BVH
actual 96 triangles yields zero nonadjacent self-pairs.

Actual same-source 50/50 finite upward bearing rays hit new underside at the original top
plane, while every corresponding original unmodified cornice ray misses. Two measured
flat contact areas .0407 each, total .0814m2, max actual bearing separation .894nm.
All 21,228 other visible mesh AABBs tested against actual new tongue; only physical host
spandrel candidate. 167 exact triangle-pair tests, 22 actual intersection contact points all
on the original y9.5 contact plane, no positive volume penetration and no unrelated overlap.
No threshold changes.

## Protected source gates
Same-instance OFF/ON/reON: all 21,230 other original/previous C30 mesh geometry+transform+
material entries exact; C10/C15/C30 unchanged. Original full 21,231 mesh count exact.
Both actual physical water input buffers recomputed from current original scene:
3,386,880-byte signed three-slice contact and 32,768-byte source visibility buffer,
zero changes; source lamp, L12 physical path, original light inventory, 9 original
preview material maps, roof/cables, 758 actual rain paths and anchors exact.
Original route551 same, zero conservative AABB hits, .842758707494253m minimum;
inherited .9m comfort criterion still FAIL. No full native visual masks claim.

## Reproduce and preserve
Use exact existing C10 fixture inputs/build-current-cpu.py and separate original C15/C30 modules.
Place these C09 source/test parts alongside its existing test-current-combined.mjs and:
1. python build-c09-fixture.py
2. node test-c09-structural-audit.mjs
3. node test-c09-seat.mjs
4. blender -b --factory-startup --python independent-c09-seat-self.py -- /tmp/C09-seat-shapes.json

Actual full initial diagnostic is published losslessly gzip/base64 ASCII, raw SHA256
07ed5d8fc3034e7284bf44bc748d253f057ed297dd0175e0063f101a01317621, 368466 bytes;
gzip SHA256 3bf1175569f24ca4ebc6a7a43c5296811e957e11ea6f375b1c23f404ebe8dc23.
Decode and decompress to reproduce exact JSON; source summary separately available.
Final geometry module SHA256 2fd8e7ad18c40a69ccc25667c723c4e34033df86b0eba0b87f60ccbb652be70d;
actual welded final instance SHA256 7d50878c703edcf7923b1ed10b2fc648c90656b9c5edc9fe450c67f1298d9abd.
No Chromium was used. Native true current same-frame neutral/macro/whole scene masks, remaining
artwork, other inherited cornice seats, current visible stage variation remain OPEN.
