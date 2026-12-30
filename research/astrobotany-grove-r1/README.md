# META Astrobotany seed-based living root network R1

Source: Adam Sturrock, AstrobotanyJS MIT, commit b0306fa94cb6e23c854ea4ed17eb0b86e273afb8. Exact untouched src/ground/roots.js plus dependencies src/core/{math,rng,noise,palette,color}.js, Git blob + SHA-256 verified against the pinned upstream tree. Exact LICENSE and THIRD_PARTY.md retained; the ground roots algorithm cites ProcThreeTree MIT. The technical geometry-only subset uses no media, voices, sound, full gallery, authored example models or WebGPU/TSL runtime. This is not a replacement of the existing Three.js r160/WebGL engine. Original fixture plants and all scene geometry are generated in code from seed; no owner asset is included in this source-only package.

## Implemented
- Exact source rootNetwork: seeded roots, terrain-aware wandering, forks, related plants joining, burial, graph adjacency, Dijkstra distances and pulses.
- Exact source rootMeshes: real chunked all-root surface geometry with three levels (sides 9/6/4, node skip 1/2/4, thin roots culled by source recipe). Source files unchanged.
- META wrapper: source negative audits first; small rock-centre corrections on a copy, mesh sampled contact repair along heightfield rock caps, synchronized duplicate/chunk seam lifts, remove degenerate faces, recompute normals only where changed. Dijkstra on corrected centre positions preserves original graph topology; original root source graph remains intact.
- Bloodshot MIT previous verified closed taper sweep integrated into three actual primary root paths from source network (not just independently generated trunk); roots use source centerline, radii, node IDs and LOD skip/sides. All other roots rendered through source rootMeshes. Same sweep utility builds original alien stems.
- Living scene: source seed 17/27/83 toggle, HQ/LOD1/LOD2, pulse button sends graph-distance root glow (WebGL material shader), neighbor crowns respond at arrival time, petal sway, orbit, zoom, pause. Procedural flowers and leaves are original META additions, not claims of upstream flower-family support. No audio.
- Portable offline GZIP+Base91 artifact with CRC startup/error path and pure fallback; no network requests.

## Reproduce
Node.js 24 (tested), Three.js 0.160.0, esbuild 0.25.12, Python 3, Playwright + Chromium/ANGLE SwiftShader for browser verification, Pillow/NumPy (native pixel comparison). The package metadata here keeps the project's existing Three r160; mirrored upstream package metadata is for provenance only (do not install its r187/WebGPU dependencies into owner projects). Bundled fflate MIT decoder retained with notices.

    node audit.mjs
    node host-audit.mjs
    node blood-audit.mjs
    node lod-audit.mjs
    node pulse-audit.mjs
    node_modules/.bin/esbuild viewer.mjs --bundle --minify --format=iife --outfile=viewer.js
    python pack.py AstroGrove1
    python native.py

Only change Chromium executable path if needed. Exact hosted file expected SHA-256 f4d2e9ac4cdc5c85d89caaba6e956de8f59110f8a036d2615f59544d52756d03, size 191355 bytes. No generated HTML, screenshots, asset buffers or external media included in source-only directory.

## Actual proof
Original source graph 3 seeds: 1406–1602 nodes, 190–211 runs, 23–44 links; repeated seed byte/hash exact, different seeds distinct; every node finite, start foot Y error <2e-9. All three source graphs connect both other plants by root distance. Source negative: 3–5 rock-center hits/seed and up to 5 LOD degenerate triangles, not silently ignored.

Host: three real Bloodshot closed primary routes for each seed and level, total 27/27 manifold with Euler 2, positive volume, no bad edges. Mesh contacts use 15 barycentric samples per triangle against the analytic upper rock ellipsoid; nine seed/LOD configurations show 0 sampled penetrations after correction (raw source-derived visual mesh had 271–4717). This is a finite sampling gate, not a full triangle-level BVH proof. Ground burial is intentional; roots below terrain are not claimed absent. Root-vs-root self-intersection and arbitrary terrain cases are not fully certified.

LOD: HQ 22,986–26,406 root triangles / 936,712–1,067,336 bytes CPU mesh arrays; LOD2 1,512–1,632 root triangles / 71,208–76,564 bytes, ~93.4–93.8% root triangle reduction. Retained centerline path length 84.7–86.4% LOD1, 50.9–52.7% LOD2; retained-polyline centreline P95 approximation error 9.5–9.7 mm (LOD1) and 25.9–28.8 mm (LOD2). Source far distances are 9 m and 24 m; do not use LOD2 for close-up quality. CPU geometry/path metrics, not observer equivalence or physical device FPS.

Native Chromium SwiftShader: 14 rendered frames across 2 orientations, seed/LOD/pulse/quiet states; GL errors 0, page errors 0, HTTP 0; live UI tap seed/LOD/pulse and camera orbit/reset verified, fallback boot READY, corrupt payload ERROR before any frame. Cold starts 3.46–3.76 s in this CPU browser. Pulse/time compared images changed 37447/21223 pixels > 5 RGB levels (includes leaf sway; CPU pulse math independently checked). Physical iPhone FPS and visual artist approval pending.

Next: optional separate approved branch for other source families, camera-driven measured LOD and normal/tangent atlas, BVH contacts on real Violet forest meshes, production terrain tests. Never apply over owner structures without preserving the prior approved model.
