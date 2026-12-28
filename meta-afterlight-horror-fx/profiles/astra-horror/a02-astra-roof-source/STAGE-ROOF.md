# Drowned City · Astra roof fabric on exact R16

Independent roof-only source for C11 (hierarchy), C12 (attachments) and C14 (damaged glass).
Base: mpaykin1/skills #407, d984ba6f7d7db6f6a77f488e2fbe031dbd295db6. No R17 city architecture, Sol, clock or paving work is included. No accepted locations are changed. Nothing here is owner acceptance.

**This source checkpoint does not claim any visual criterion passed.** Frozen WebGL checks and independent art review belong in the subsequent receipt. This is an additive branch; do not merge into main. Compare against the owner's reference by hash b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239 (separate approved handoff cc1f4f4ad3e27d41012ab13bd5a02c8564107c41). No source image is embedded or redistributed in the HTML.

## What changed
- Physical braced haunches seat on the original right column shafts and underside of archived curved beams. A skew lattice wind truss links actual chord panels of bays 4 and 3; it is not a screen-space silhouette. The hierarchy also adds secondary partial hoops, a deeper recessed eave frame, alternately oriented web members and a genuine double-flanged rolled profile with small clipped lips.
- Machined bearing clevis plates straddle the haunch with penetrating pins and hex keepers. Actual end shoes, splice plates, rivets and short repair welds attach the eaves to the pre-existing structure. Distinct source materials share existing high-resolution maps instead of duplicating a bitmap atlas.
- Twelve individual 7 mm thick fractured sheets retain fitted pieces of a broken glazing system. Buckled channels, opposing channels and folded clips grab real solids. Fracture polygons have 12–13 vertices, local variation, real missing regions and two glass tints. Thin-sheet transmittance is angle-dependent; this is not a claim of caustics or full physical refraction. Never fill open bays with dark alpha cards.
- All existing roof/window/clock/tram/cable geometry remains. Geometry-based rain interception indexes final real faces. Closed-shard top cap boundaries supply runoff edges while all faces take part in solid intersection. Old drip opportunities are not artificially forced.
- The 310 opaque source parts render in 3 opaque groups, plus 12 separately depth-sorted shells. Per-face owner mapping recovers individual assemblies for real touches/orbit. Geometry is not reduced. The source's 39,804 corner tuples (positions/normals/UV/colors) survived exactly. The original test run caught a one-ULP normal renormalization on identity transforms; the adopted implementation skips this transformation.
- The first drafts intersected the archive's broken pendant and arcade spandrel, overlapped duplicate posts/fixings between spans and shared a purlin axis. The final CPU pass re-routed the brace, trimmed the masonry-side members, moved two glass cell families, separated the eave bearings, and assigned each boundary post to one bay.

## Reproduce
From the new source directory with the peer **exact R16** tree and its pinned Three r160/esbuild 0.25.12 dependency layout:

    python rebuild-roof.py ../drowned-city-reference-round16
    node audit-fabric.mjs
    node verify-roof-native.cjs
    python evaluate-native-rf.py

The audit uses actual original Three geometries before/after this source, true triangle contacts and detached controls, winding/watertightness and corner-tuple equality. It does not assert universal scene-wide dynamic collision, identity to the owner sketch, physical iPhone performance or all 85 criteria.
Native requires offline Chromium+SwiftShader via Playwright. Its fixed 844×490 hero phase/position/exposure, original masks and 390×844 portrait are inherited. Additional close views are original diagnostic camera positions, not additional owner references. Input reference bytes remain outside this package.
