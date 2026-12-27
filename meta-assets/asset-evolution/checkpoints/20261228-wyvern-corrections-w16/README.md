# W16 — Exact predictive repack of source Sail corrective fields (28 Dec 2026)
Owner-authorized continuation of the same four pinned MIT Tailfin Wyvern models. Original source Felix Yang, commit `905a6323d50ffa571c5c6c0ee0d68885c08521a6`. All W15 source geometry, UVs, skin joint/weight bytes, literal optimized triangle indices, original authored animation channels, 12 existing corrective POSITION/NORMAL arrays per family and source textures remain exact. **This is a source-compatible entropy-code improvement of the existing approved corrective fields, not a runtime reimplementation of the original simulation solver.** No new animation or model.

## Actual optimization
1. Recover exact W15 reserve and previous pinned W13 source correction descriptor + native source Sail grid map. Decode every actual target float field from W13 and assert original 12 array SHAs; map to shared-component integer lattice in original source-sorted order. Original W13 residual predictor replayed independently and reproduces entire prior raw payload verbatim.
2. Benchmark 13 actual alternative lossless residual layouts (field interleaving, byte lanes, bit planes, sparse masks, split-low varint, etc.). Split-low interleaving reduced original map bytes across all four without changing values.
3. Evaluate source-grid local predictors per field, then per source panel (gradient, median gradient, Paeth, left/up linear extrapolators, mean, left/up); choose exact cross-reference to earlier same-kind/same-component corrective fields, scaled by exact power-of-two lattice factor with sign/shift. No learned/approximate residual. Candidate per-panel vs global selected by actual compressed map+spec sizes.
4. Encode signed integer residues exactly with zigzag, interleaved low7 lane and high varint lane. Retain original source map fallback prefix bytes; compress resulting stream with Zstd19. Decode source-sorted exact arrays in Web Worker, restore original exported order before GLTFLoader. Every correction float must match original W13/W15 SHA exactly.
5. **Reject regression:** initial panel decoder failed five original NORMAL fields due an original source-grid cross-panel neighbor retaining previous panel's predicted difference. Repaired by rebasing previous actual decoded value under the current panel's selected cross-reference. Evidence `development-negative.json`, malformed gates, all 48 exact corrective arrays. No pixel render claimed for rejected version.
6. Rebuild complete W16 hydrated JSON+binary **in memory** and compare exact W15 reference bytes. Validator runs on actual candidate memory without writing redundant 97MB hydrated files. Preserve exact original templates (W16 symlink to W15), all W15 views, source indices, bones, clips and actual correction fields.
7. Actual native matched 96 PNG source/candidate near/far, eye/mouth/armor/wing macro, all16 original clips 3,288 pose groups at120Hz, Sail/armor/eye-mouth actual skinned deformation hash, AABBs and indices, source anatomy reset, actual offline cold autoplay and manual touch/portrait+landscape. No physical iPhone hardware FPS or full-world/flight self-collision or novel model evidence. Full standalone <500,000 byte goal remains open.

## Recovery and repeat
Exact W15 reserve Library `libfile_c7a9b98d5ee08191a1145d8eb01503b9`, SHA `92f911e64031540e775725170165d62f6efdb3ce4cb153825a458edbcb7c3ea6`. Verify 737 manifest entries. Work under `w16` sibling of W13m, W14, W15. Symlinks: earlier W12/W14 as instructed; `w16/proc-models -> ../w15/proc-models`, `w16/qa/three -> ../../qa/three`, `w16/qa/meshopt_decoder.mjs -> ../../qa/meshopt_decoder.mjs`. Restore pinned deps Three0.160.0, Meshopt0.25.0, esbuild0.25.12, fzstd0.1.1. Preserve original W15 templates and reconstruct exact W15 hydrated reference if not already present (W15/hydrate_node.mjs). Materialize W13m/W14/W15 recipe payloads and rebuild previous W14 scute and W15 eye workers.

```bash
cd w16
python materialize.py
node verify_morph16.mjs
node test_negative.mjs
node hydrate_verify.mjs
# Optional independent exact replay/optimization of existing correction values:
python experiment_morph.py
for n in Ironback Needlewing Crownback Reedclaw; do
  node extract_morph.mjs "$n" # temporary integer field arrays; not packaged in recovery
  python predict_pack.py "$n"
  python panel_pack.py "$n"
done
python record_payloads.py
node verify_morph16.mjs
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline-morph-worker.mjs --bundle --format=iife --minify --outfile=offline/morph-worker.bundle.js
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline/runtime.mjs --bundle --format=iife --minify --outfile=offline/runtime.bundle.js
for n in Ironback Needlewing Crownback Reedclaw; do python offline/build.py "$n"; done
node qa/verify_full.cjs
for n in Ironback Needlewing Crownback Reedclaw; do node offline/verify.cjs "$n"; done
node offline/verify_auto.cjs
python build_proof.py
```

Keep inputs/outputs/source rights. The exact compressed payload and verified SHA remain authoritative; no invented corrective fields. Source solver not exposed or reconstructed. Proof `proof.json`, `morph-decoded-proof.json`, `hydrated-byte-proof.json`, actual native `qa/full-proof.json` and offline receipts, negative gates. The final candidate source branch deliberately preserves all W15/Final Boss/GNM/Rust/Bevy/Luna work.
