# W15 — Exact source Iris, Cornea and mouth surface generation (28 Dec 2026)

Continuation of the same four original authorized MIT Tailfin models, pin `905a6323d50ffa571c5c6c0ee0d68885c08521a6`, © Felix Yang. All W14 source/approved geometry, rigs, 16 original clips, corrective Sail morph fields and prior anatomy recipe preserved. No new movement, new model or generic primitives.

## Source-native method
- Observe original Blender `skull.py` Iris radial fibers/pupil, `_shared/skinning.py` native lens, gum and palate sweeps, original cheek and tongue closures. Native capture emits two iris grids (11,368 per family) and 19 Cornea/inner-mouth source grids: two lens, fourteen sweeps, two cheek, one tongue (5,835 native source vertices/family, exported 6,193 due original UV seams). Preserve authored eye asymmetry, black slit pupil, fibers, gum/tongue/palate details.
- Actual JavaScript source replay from original equations, source profile from pinned native generator. Independent Blender source oracle position max <=2.862e-6 original units, UV exactly, source color max 1.193e-7. Actual exported source mappings max nearest <=6.16e-5 model units. All 70,244 exported vertices selected across four source models have source position/normal/UV/color predictors; no raw fallback needed.
- Use source shared-component Meshopt lattice and exact signed integer residues (Iris pupil degenerate source normal ambiguity corrected by exact residual). Retain original joint/weight bytes and literal original optimized triangle indices. Exact decoded 48 selected attribute arrays and all 754 decoded W14 buffer views, accessors, nodes, skin/mesh/material/animation metadata. **Not** a procedural reimplementation of original optimized index or skin stream. Source geometry is exact to accepted W14 decoded assets; does not undo W8/W10 prior acknowledged precision decisions.
- Strip only the 12 selected attributes from each original template. Rehydrate via source-generated exact arrays before actual GLTFLoader. All other original compressed streams copied exactly, four source model templates persist. Source selected compressed Meshopt bytes ~925k across four → compact source map/spec Zstd/deflate payload ~98.4k; actual whole standalone HTML bytes measured separately (including engine, all other workers/texture recipe/clip bytes).
- Test all source clips at120Hz, original anatomy reset, 96 actual native matched near/far/macro/wing/eye/mouth render pairs, real CPU skinned eye, armor, Sail deformations and AABB/index hashes, offline file:// normal cold and manual touch/orbit/pinch. No physical iPhone hardware/FPS, full collision/flight or new variant claims. Full standalone <500,000B target not yet reached.

## Reproduction
Use W14 exact reserve Library `libfile_11b31f4157cc8191a6c2496f6d25c2c1` SHA `8c8daffa6af0750555eb188c4aca210d19f11bca67aeb24b35761af535397980`. Verify all 664 manifest files, preserve prior W13/W14 exact source. Work under sibling `w15`. Symlink `w12/proc-models -> ../w11/proc-models`, `w14/proc-models -> ../w13m/proc-models`, `w15/upstream -> ../w9/upstream`, `w15/qa/three -> ../../qa/three`, `w15/qa/meshopt_decoder.mjs -> ../../qa/meshopt_decoder.mjs`. Restore same exact pinned Blender4.3.2, Three0.160.0, Meshopt0.25.0, esbuild0.25.12, fzstd0.1.1. Regenerate dependent W14 scute worker bundle.

```bash
cd w15
python materialize.py
node test_negative.mjs
node hydrate_node.mjs
node verify_decoded.mjs
node validate.cjs
# Optional actual upstream native source replay and independent recipe re-pack
blender -b --factory-startup --python capture_eyes.py
node extract_eyes.mjs
python mapping.py
node test_source.mjs
node pack.mjs
python pack_zstd.py
python record_payloads.py
# Preserve actual published spec, map and proc-model hashes
node strip_eyes.mjs
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline-eye-worker.mjs --bundle --format=iife --minify --outfile=offline/eye-worker.bundle.js
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline/runtime.mjs --bundle --format=iife --minify --outfile=offline/runtime.bundle.js
(cd ../w14 && ../w8/tools/esbuild-local/node_modules/.bin/esbuild offline-scute-worker.mjs --bundle --format=iife --minify --outfile=offline/scute-worker.bundle.js)
for n in Ironback Needlewing Crownback Reedclaw; do python offline/build.py "$n"; done
node qa/verify_full.cjs
for n in Ironback Needlewing Crownback Reedclaw; do node offline/verify.cjs "$n"; done
node offline/verify_auto.cjs
python build_proof.py
```

Archive proof includes raw native source oracle summaries, actual source mapping, selected array SHA, original packed protected-view receipt, decoded-view proof, validator and negative controls, native full comparison and offline runtime receipts. `materialize.py` verifies actual base64 chunks against SHA and makes raw map. All source artifacts are regenerated only from the exact MIT source + prior approved donor.
