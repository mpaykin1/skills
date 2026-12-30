# META Bloodshot closed sweep pilot
Original author: Anomaly, 2026, MIT. Exact pinned upstream source is in upstream/sweep3d.blood, with independently checked Git blob and SHA-256 in PROVENANCE.json. No movie, sound, example art, owner model, or private assets included. The original demonstration generated here is a tapering oval root/strut for modular vegetation and mechanical/ruined-architecture systems.

What is source-derived: the cubic section interpolation with 1e-6 radius floor, parallel-transport projection of a broad axis into the normal plane, stable fallback axis, elliptical radii and analytic first normals, curved/tapered wall normals, and closed endcaps. The JS port does the full mesh algorithm. Input validation and UV seam duplication for atlas use are META additions, not claims about upstream. No installation of the Bloodshot film engine was needed.

Native compilation proof: the exact source-derived scalar oval profile formula was isolated in a standalone Blood 0.0.23 package and compared against the JS port on 205 stations × 5 scalars (x/y/z/width/depth) plus one radius floor check, tolerance 1e-6. 1/1 actual native test passed on Clang 19; this proves the profile formula on actual pinned Blood CPU, not execution of the full engine or full geometry code in Blood. Exact release checksum matched both GitHub release metadata and upstream Bloodshot Linux pin. The release target is f3fc22cb...; the official signed/archive binary reports internal #304e45c1; both are documented as distinct identifiers. No speed or physical mobile claim.

## Reproduce
Requirements: Node.js (JS sweep + independent GLB creation), Three.js r160 (comparison of same path against the existing META A80 wall-system pipe route), Python 3 (generate Blood test), exact official Blood v0.0.23 linux-x86_64 compiler plus its unpacked adjacent std-store, Clang 16+ (tested 19.1.7), optional Blender 4.3+ CPU for independent GLB import, welded topology and preview. Use a temporary local directory, never global install. Three MIT notice, Bloodshot MIT, and exact Blood compiler notices are in licenses/. The Blood compiler binary is not redistributed.

    node demo.mjs
    node baseline.mjs
    python generate-blood.py
    mkdir -p compile
    cp meta_sweep.blood package.blood compile/
    cd compile
    BLOOD_CC=/path/to/clang /path/to/blood --db /tmp/bloodshot-sweep-db check
    BLOOD_CC=/path/to/clang /path/to/blood --db /tmp/bloodshot-sweep-db test

Upstream archive: https://github.com/anomalyco/blood/releases/download/v0.0.23/blood-0.0.23-linux-x86_64.tar.gz
SHA256: 22bc7b4896607dfc0d69dab91db54416b94367b81646e77d12054f682866ec9a
Check before extraction. Later compiler versions may be incompatible. Run native compile commands only in compile/ so the compiler does not treat vendored upstream reference as a standalone package. The exact test-native.log and check.log are included; initial attempt without local Clang refused native linking, resolved using the existing isolated Clang19 binary. No system package changes.
Optional: run Blender headlessly from source directory: blender -b -t 2 --python blender-check.py. The generated GLB is independently imported and weld-tested.

## Measured algorithmic value
Compare the actual A80-style pipe code route (Three CatmullRomCurve3 -> constant-radius uncapped TubeGeometry) against the original-asset fixture at matched 61 stations×16 sides. The constant radius is chosen as mean of wanted profile; it has 32 boundary edges/1920 triangles and profile MAE 0.034642, end/base width ratio 1. Source-derived sweep has zero boundary/nonmanifold edges/1952 triangles (32 caps), profile MAE ~2e-17, end width ratio .2, additionally supports oval cross section without inventing texture detail. This is a scoped capability comparison: conventional tubes remain preferable for round constant radius sections where intentional open ends or existing visuals matter. Do not replace existing owner geometry automatically.

Initial milestone generated and audited geometry in JS and confirmed scalar equivalence in native Blood. Full source method native execution is documented below. CPU geometry V=978,E=2928,F=1952, Euler=2, positive signed volume, no bad/degenerate triangle edges, unit normals, orthogonality max 1.25e-16, minimum neighboring broad-axis dot .998729. Four malformed inputs rejected. GLB 46,100 bytes includes UV seam split. A generated output is not part of this source-only directory.

## Stronger native mesh proof (after initial scalar pilot)
The complete original Mesh3D.sweep function and its oval_at/oval_point helpers are extracted byte-for-byte as an unchanged prefix of the exact upstream file (not the filament convenience method). A minimal independent V3 math and compatible Mesh3D storage shim replaces unrelated rendering, material and engine dependencies. The full native Blood method was compiled and executed with the official 0.0.23 compiler and Clang19. The original-sweep topology test and a complete JS port vs native buffer comparison both executed in a fresh database, 2/2 PASS. Use:

    node demo.mjs
    node generate-full-parity.mjs
    cd compile-full
    BLOOD_CC=/path/to/clang /path/to/blood --db /tmp/bloodshot-sweep-full-db test

Full parity: 978 positions, normals, UVs and 5856 triangle indices = 13,680 scalar/index comparisons. Every index matches exactly, all position components within 3e-5, UV within 1e-6, normals within 1.2e-4; every native normal unit-length. Numerical precision note: initial stringent component normal tolerance 1e-4 was rejected by actual f32 sweep vs f64 JS; explicit max-error calibration measured 0.000110864639. Final documented 1.2e-4 tolerance reflects expected cancellation error in finite-difference tangents at step ±0.003, not exact float equality. No geometry indices or user assets changed. Full native logs and negative calibration receipt are included. This is now direct execution of the source geometry algorithm, still not a build of whole Bloodshot.
