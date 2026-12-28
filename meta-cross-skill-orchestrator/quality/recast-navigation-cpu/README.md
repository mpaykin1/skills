# META Recast Navigation — optional independent offline native CPU QA

Status: **verified scoped navigation audit and bounded waypoint correction, not a
runtime adoption, physics replacement or visual criterion**. Use the original
RecastNavigation upstream v1.6.0, pinned commit
`6dc1667f580357e8a2154c28b7867bea7e8ad3a7`, tree
`d6cec358e2fb658cd62ff1cb4a6640323f47c481`, zlib license in
RECAST-LICENSE.txt. No modified upstream sources. The C++ adapter calls actual
Recast voxelization, clearance erosion, regions, contours, poly/detail mesh and
Detour nearest-poly, path, straight path and real navmesh raycast. This is not
UNIGINE integration.

## Optional routing / fail-closed guard

Use when a project needs walking NPCs, route validation through actual
architecture, local path planning or navigation clearance. Do not install it for
a non-moving scene just to add an engine. Do not replace existing Rapier live
solver, Jolt independent oracle, Blender/Coal geometry audits, exact source
collider registry, fixed contact checks, motion/animation quality or any owner
art/85 criteria. No duplicate live solver. No unconditional WebAssembly or
native nav bytes in the autonomous HTML.

1. Export real source triangles (position transforms, topology and instance
   transforms), not placeholder boxes or screenshots. Preserve source
   geometry/material/animation and documented collision set. Exclude shaders,
   nonphysical transparent VFX and known diagnostic-only surfaces; include
   physically registered transparent obstacles. Independently measure actual
   floor height and source identity. If world contains water, stairs, jumping,
   moving doors or dynamic hazards, declare and test the movement profile rather
   than assuming Recast supports all modes. Static source only here.
2. Fix agent radius/height/climb/slope and voxel scale from the intended
   locomotion and actual gameplay dimensions before comparing. The benchmark
   keeps radius .24m, height 1.75m, climb .20m, slope45°, cs .08m/ch .02m;
   these are not universal defaults. For explicit gameplay-space policy use
   a separately declared constrained ROI, not artificial replacement geometry.
3. Execute actual pinned native Recast and Detour. Record geometry/route SHA,
   build time, nav bytes and deterministic repeat. Require actual nearest refs,
   strict XZ point-over-polygon and explicit snap/height limits. Reject partial
   path or missing endpoint; verify actual terminal polygon and straight-path
   end. A raw AABB-camera route and foot-level walkability may disagree.
4. Validate complete candidate edges with real Detour raycasts plus every
   5cm strict point membership **and original source collision guard** (motion
   dependent in other projects). Preserve blocked/negative evidence rather than
   dropping boundary misses. The bounded adapter proposes nearby *inside*
   corners (max .16m / two grid cells; actual result .02m) without changing
   thresholds, endpoints, geometry, nav data or collision policy, then checks
   every complete edge again. If no valid candidate, HOLD; no guessed path.
5. Pass real blocked endpoints inside actual closed solid geometry only after
   independent triangle-parity proof and native blocked ray. Nearby-poly
   snapping is not a positive path. Compare old guard negatives in full and
   constrained modes; **retain both** gates if they disagree. Runtime use needs
   real dynamic obstacle, continuous collision/contact and locomotion tests,
   actual mobile performance, native frame replay, full project QA and size.

## Actual A02 benchmark

Exact prebatch R18/R2/K4 with selected C09/C10/C15/C30/C13 source modules
from #416/#432/#447. The source exporter uses both original actual geometry and
original registered colliders, not a toy fixture. Source headers/fixture can
be reconstructed from #432's build-current-cpu.py and #447. Verify six source
SHA256s in prepare.py, reconstruct your authorized local fixture privately,
then run `python prepare.py <exact_fixture_dir>`; it appends only a temporary
CPU test module and deletes that module afterwards. Upstream source can be
fetched separately (official GitHub, free) with explicit authorization, exact
pinned identity, tree and license; `sh build_and_run.sh <upstream_checkout>`
compiles the independent C++ harness and repeats both native nav builds.
The exact original source, raw triangles, nav binaries, targets, path
coordinates and full internal receipts remain local, not in this package.
Only aggregate evidence and the reproducible source adapter are included.

- 194241 actual transformed triangles / 2315 mesh/instance records, 1254 actual
  source collider boxes. Original 551 camera probes 0 hits, minimum
  0.842758707494253 m; inherited .9m comfort gate **still fails**.
- Hall nav 50112 B /225 polygons; constrained scene policy nav 9168 B/39.
  Native CPU generation ~0.18–0.25s and ~0.03–0.06s respectively (this machine,
  not client FPS). Deterministic actual native nav and source triangle bytes.
- Original raw camera route only 490/551 hall and 494/551 constrained accepted
  by actual foot-level nav. Direct native ray stopped 15.68% / 10.18%.
  Returned complete raw Detour paths had strict single-nearest boundary sample
  misses 2 / 4 (all-corridor check still 2 / 2); preserve these failures.
- Original hall allows 21 of 26 old camera-policy blocked points. Constrained
  policy rejects 26/26; the existing gameplay guard is indispensable.
- Five real solid target negatives (four arcade pier cores, one actual tram
  structural rail) verified inside original source geometry with 30 odd-parity
  triangle rays. All five rejected by strict nearest and all five real native
  nav rays stop; no off-mesh links.
- Bounded inward-waypoint validation found actual complete paths of 27.7294m
  and 27.6301m, each 3/3 clear native edge rays and 559/559 or 557/557 strict
  sampled points with zero old collision hits, endpoints locked, max actual
  shift .0200006m. Raw rejected paths remain in aggregate proof. This is an
  independent offline demonstration, not applied to the game.
- ASan/UBSan both modes no diagnostics, same native nav bytes and waypoint
  result. LeakSanitizer unsupported under executor ptrace; memory leak test
  not established. Compiler warnings in upstream remain unchanged.

This advances independent navigation QA only. No artistic acceptance, physics
replacement, full-game collision or dynamic navigation certification. No game
runtime bytes changed. Keep previous source, raw negative and approved builds.
