# META Astrobotany Ruin R2
R1 was owner-approved and preserved unchanged; this is a separate source-authentic branch demonstrating three distinct upstream climber forms. All support geometry is newly authored, not a copied owner ruin or upstream gallery asset. No voice, media, music/audio, trailers, or owner/private model data.

Source: Adam Sturrock, AstrobotanyJS MIT, b0306fa94cb6e23c854ea4ed17eb0b86e273afb8. Exact licenses LICENSE and THIRD_PARTY.md (ProcThreeTree MIT derivation in source root and climb algorithms). PROVENANCE verifies relevant original Git blobs and SHA-256. R1 rootNetwork/rootMeshes and dependencies copied unchanged. Exact source climbSurface BVH also unchanged. Extracted creep/plant/rest/settle path body: byte-for-byte upstream suffix, verified by receipt. Extracted BASE/HABITS, leafLook/edge/COLS, adaptive thin, STEMS profile blocks unchanged. habit() resolves three known base-family paths and mirrors the upstream fallback when genes are unspecified. Source leaf-site sampling/shape/LOD maths ported to standalone buffers; original authored decorative lantern and colored foliage materials in the host, not claim of upstream full grow() engine.
- Ruinvine: ivy outline, fine lattice/fusions, hanging growth and lit knots.
- Skyvine: heart outline, rope-type tapered stems and small original hanging lanterns.
- Wallvine: split outline, cords/fusions and distinct purple foliage.
- Root network/pulses retained from R1, same source seed graph; actual primary root paths and all vine stems use verified Bloodshot MIT closed taper sweep. Three LOD levels (root source LOD, vine source adaptive path thinning and stable leaf-site subset with source share 1/.7/.15).
- 624-triangle closed original ruined arch support, uneven stone blocks/annex. Exact surface query builds BVH, path holds and wraps genuine support. Host broad-phase only rejects points provably outside every block AABB; actual source inside() is used for candidates.
- CPU negative cases: raw wallvine sources had inside points and cut segments in seeds 27/83. Host prunes affected spans/dependent branches, preserves source itself. For stem surfaces and moving leaf blades, source sample projection and conservative contact repair; reject unresolved leaves. 9 seed×LOD configurations, 606 closed manifold stems (Euler 2, positive volume), 0 bad edges; 8,580,579 tested support samples after repair/culling across actual stems and five sampled leaf sway phases, 0 penetrations. 141 unresolved leaf candidates discarded rather than falsely reporting pass. Finite sampling gate, not exhaustive BVH triangle collision proof; root-to-stone-base cavities and self-intersections outside this audit. Root mesh also passes analytic sampled rock contact audit as R1.
- Vine-only LOD0 43,464–95,052 triangles; LOD2 3,512–6,904 (~91.9–92.7% reduction), leaf count 403–838 versus 60–128. Geometry is deterministic per seed. Fewer fine leaves at far LOD are intentional, not full close-up graphical parity.

## Reproduce
Node.js24, Three.js0.160.0, esbuild0.25.12; Python3 for GZIP+Base91 pack. Optional Playwright Chromium/SwiftShader + NumPy/Pillow for native checks. Upstream r187/WebGPU/TSL runtime is not used. No global installs needed if local r160 environment exists.

    node path-audit.mjs
    node vine-audit.mjs
    node host-audit.mjs
    node blood-audit.mjs
    node lod-audit.mjs
    node pulse-audit.mjs
    node_modules/.bin/esbuild viewer.mjs --bundle --minify --format=iife --outfile=viewer.js
    python pack.py AstroRuin2
    python native.py

Artifact tested SHA256 85f0650cf970f2a377b21eb95d69ad95128304ed0d2171e1bc7eab8c66bd3834, 206779 bytes. Source-only package excludes generated HTML/screenshots and generated geometry; mirrored upstream original modules under upstream/ are references only. Current local runtime uses exact geometry extracts, independent source-authentic code not a new WebGPU renderer.

## Native release receipt
Chromium + SwiftShader actual execution completed in both orientations, 14 real frames, 7 states each (seed17 HQ/pulse/quiet, LOD1/LOD2, seeds27/83); GL/page/network errors all zero. UI seed, LOD, pulse, orbit/reset verified; fallback READY, damaged payload ERROR before any frame. CPU-browser cold start 7.29–7.78 sec. Combined pulse+animated foliage frame change >5 RGB levels: 11,531 landscape pixels and 7,317 portrait pixels. No physical iPhone performance claim. Actual root closure audit: 27/27 closed root sweeps with Euler 2, positive volume and 0 bad edges. Local rebuild of source-only created byte-identical exact artifact; R1 source/HTML deliberately unchanged.
