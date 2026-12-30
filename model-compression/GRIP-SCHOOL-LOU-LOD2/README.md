# Grip School Lou: optional source-native crowd LOD route (not game-fit)

Attribution required: **Grip School by Jared Friedman, made with Astra (CC BY 4.0)**; original source commit `c06633712730102292b171cd53f78c47ededa55e`, explicit model/wardrobe/textures/rig/animation license https://creativecommons.org/licenses/by/4.0/. Code is MIT; MakeHuman HM08 source base, targets and weights CC0; original names fictional. No maps, audio or external assets distributed. This source-only directory intentionally contains no GLBs, texture pixels, runtime binary, packed model, HTML or screenshots; fetch exact licensed master only for local approved use.

## Gate and scope
- Original HQ 5,284,600B, 49,596 vertices/79,575 triangles; LOD1 898,616B 10,645/14,869; LOD2 243,268B 3,373/4,498. All 60 rig nodes, inverse binds and 366 common skeletal channels /7,418 source keys exact. Six original clips `idle_stand`, `bell_pull`, `talk`, `lean_out_look`, `punch_ticket`, `push_turntable`. Original facial and prop morphs retained only where source actually has them. LOD1 removes separate Metal/Goods and its Perforate morph; LOD2 source has one merged Crowd primitive and no facial/prop morph channels, but real instrument/ticket/punch joint weights and some accessory geometry remain. No new animation, exact articulation, or rig changes.
- Source `KHR_texture_basisu` mip decode and `EXT_meshopt_compression` required; Khronos validator has zero errors and known unsupported-extension warnings. Verify actual decoder reads all 171 levels and 461 LOD2 accessors independently before playback.
- 33 matched CPU Blender Cycles diagnostic renders (fixed light and camera) yielded LOD1 ROI SSIM .87366–.9563 and LOD2 .77071–.9008. LOD1 silhouette IoU .99015+, LOD2 .97082+, worst macro RGB MAE10.97/18.54. **Both fail strict near-view visual parity; not equivalent HQ replacement.** Use native source LOD2 only for distant crowd/archive if posture is separately accepted.
- **GAME INTEGRATION BLOCKED**: source `idle_stand` neutral left/right knee included angles 156.69–157.96° at 6 actual phases. Owner prohibits standing heroes on semi-bent knees; do not silently retarget, synthesize or soften this threshold. Source motions are preserved as reference, not adopted into a game. Only a separately approved suitable original/licensed donor could resolve.
- Optional standalone source LOD2 candidate R2 exactly 476,841B (full offline runtime; no hidden network assets), SHA256 `eec88169ede374d4325c5413245f656c848dce6452274e9af0c9de3cdc76f9bd`; exact decoded 461/461 accessors and all 9 source RGBA mips; 366 tracks, 7,418 source keys; 36 CPU samples/121,428 vertex evaluations. Independent exact source Blender evaluator vs Three runtime max symmetric nearest 26μm. No original author renderer or HQ visual equivalence.
- Native direct file Chromium/SwiftShader landscape844×390 cold .417s, portrait390×844 .531s; 6 valid natural clip frame pairs, 0 JS/HTTP/WebGL errors, real tap, pinch .95→.48m, orbit −1.44rad, exact saved camera+time inspection transaction. Physical iPhone/hardware/FPS untested; never upgrade this limited result to full game. Native landscape `push_turntable` second screenshot crossed clip boundary, explicitly invalid; actual corrected portrait witness replaces it.

## Reproduce
Copy scripts into a fresh isolated writable work directory. Retain exact source archive separately. Python>=3.10 (Pillow, numpy, scipy), Node 20+, `meshoptimizer@0.25.0`, `gltf-validator@2.0.0-dev.3.10`, optional Blender CPU 4.3+ and Playwright Chromium. `fetch-exact.py` verifies both Git blob/SHA256 and bytes for only three authorized models and required pinned BasisU+Three runtime code/licenses. Set `MESHOPT_DECODER` and `GLTF_VALIDATOR` to absolute module paths if package subpath resolution is unsupported. `CHROMIUM_EXECUTABLE` is the actual local pinned executable for native tests.
```sh
python fetch-exact.py
node decode-source.cjs
python repack-decoded.py
node pack-lod2.cjs
python make-html.py
node test-lod2-runtime.cjs
blender -b -t 2 -P render-lou-cpu.py
python compare-cpu.py
blender -b -t 2 -P independent-skin-blender.py
python compare-independent-skin.py
python native-landscape-executed.py  # record known invalid fast final screenshot separately, iterate evidence only
python native-portrait-executed.py
```
Exact source data hash is required. Gzip bytes and PNG renderer hashes may vary with zlib/Blender versions, hence do not substitute size or pixel sameness for the semantic-byte gates. No external URLs at runtime; HTML requires browser DecompressionStream/gzip and WebGL. No synthesized new source motion. Actual native receipts include rejected fast clip temporal witness. The exact loader currently deliberately rejects unknown cardinality/hierarchy/material/animation contracts; do not deploy against other characters without a new measured manifest and source qualification. For family expansion reuse the workflow and build schema from each eligible original LOD independently. Compression and asset catalog are separate from art and neutral-pose acceptance.
