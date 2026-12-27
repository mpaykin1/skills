# Violet SOL-05 — independent source module, v1.0.0

Source: user-supplied `Violet5-Atlas-Slim(2).html`, SHA-256 `923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b`. Reference video: user-supplied 5.133 s, 990×512, 30 fps; one source frame at 1.0 s is retained locally for visual review (not redistributed). The source game is untouched. The SOL-00 whole-game freeze remains unverified; this module is independent.

## Run

Open `Violet-Forest-SOL05-HQ.html` or `Violet-Forest-SOL05-Compact.html` in a WebGL2 browser. Six camera controls: north/east/south/west/top/under, drag to orbit, wheel to zoom, pause. `?seed=42871` chooses a repeatable forest; `window.Violet05.models` exposes the generated geometry. Both pages contain Three.js extracted from the supplied HTML, original forest-path descriptors, generator and shader. No network requests or external assets.

Reproduce: `python scripts/extract_source.py /path/to/Violet5-Atlas-Slim\(2\).html src/source-forest.json`; `node tests/verify.js`; `node tests/roots_and_anchors.js`; `node scripts/export_geometry.js`; `blender -b -t 4 --python scripts/render_blender.py`; `python scripts/package.py`. Run from repository root with `sol05/` as here, or adjust script paths. Blender render verifies the same generated vertex/index arrays; browser/WebGL rendering was unavailable in this workspace.

## Construction

Four original packed wood path families are decoded with Violet5 fp24/packed-path codec, SHA bound. Six seeded trees, 48 ground-bonded buttress roots, 12 arch arms, 84 secondary branches, 368 accepted hanging/bridged vine tubes and 348 leaves. Root soil sampler and source spline geometry are used directly. Each authored vine/leaf starts at an indexed wood vertex. Two-ended drapes sag 0.70–1.8 m. Shader bark has local axial grooves, fractures, broad mottling and normal-dependent moss tint; this is a procedural approximation, not a scanned bark texture.

Atlas Lithium: four source families reused over six seeded instances, analytic path representation, shared wood/vine/leaf shader, UInt16 indices per mesh, no external textures. Compact quantizes path descriptors to four decimals, preserving mesh topology. It does not use reduced tube tessellation: the candidate reduction is deliberately not part of the compact page. Compare `evidence/compare-hq-compact.json`; both pages use equal cameras and model counts. Compact saves 6090 bytes (749560 → 743470 bytes). Maximum vertex difference 0.000303 m. At 640×640, six CPU views yield 52.22–59.30 dB PSNR and silhouette IoU 0.99982–1.00000; at two extra camera scales IoU=1.00000. These are Blender Workbench comparisons, not WebGL image claims.

## Criteria V-040–V-049

| ID | Status | Direct result / remaining gate |
| --- | --- | --- |
| V-040 | NEEDS_REWORK | 3 path orders, six views, 509 source branches checked with 0 free sockets; full mesh intersection sweep not completed. |
| V-041 | BLOCKED | Six distinct deterministic seeds and four source families confirmed; acceptance requires 12 silhouettes, only six rendered. |
| V-042 | PASS | 368 vine tubes; 776 vine/leaf endpoint anchors checked: all reference wood vertices participating in wood triangles; analytic socket offset 0 m. |
| V-043 | NEEDS_REWORK | 60 two-socket bridges sag ≥0.702 m; 308 one-socket hanging vines lack a second support and the >80% curvature acceptance was not established. |
| V-044 | PASS | Wood/vine anchor flex 0; sampled wind tip displacement from rest 0.0323–0.1003 m across recorded sample times, within 0.02–0.15 m; 120-time leaf model samples. Browser motion capture pending. |
| V-045 | BLOCKED | Render shows spatial overlaps but no ID/depth ROI mask aligned to reference frame; ≥3 layers in the prescribed ROI unmeasured. |
| V-046 | PASS | 48 root endpoints match terrain−0.04 m; 1008 interpolated center/radius terrain probes yielded 0 floating surface samples (>0.02 m). |
| V-047 | NEEDS_REWORK | Shader moss depends on surface normal and mottling, but has no explicit humidity/age mask; dry fresh-cut exclusion unproven. |
| V-048 | PASS | Synchronized Blender HQ/compact silhouette IoU ≥0.99982 across six views and 1.0 at two distances; central arch retained. Browser LOD switch not tested. |
| V-049 | BLOCKED | 120 model-space samples produce leaf jerk p95 0.02011 m/s³; 120 rendered optical-flow frames were not captured. |

PASS applies only to the stated independent measurements, not to the entire Violet game. `evidence/metrics.json`, `evidence/geometry-gates.json` and `evidence/compare-hq-compact.json` contain numbers; scripts reproduce them. Source-owned material and video are only used from provided files. The source HTML and movie are not included in this module.
