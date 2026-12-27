# W14 — exact original Osteoderms lamella and sweep source recovery, 2026-12-27

Owner-authorized continuation of the four existing MIT Tailfin Wyverns. Source: Felix Yang Tailfin pinned `905a6323d50ffa571c5c6c0ee0d68885c08521a6`. Preserve approved W13 full decoded assets/16 original animation clips, W10 scute geometry and anatomy variations, source UVs, skin weights, indices and all six corrective morph targets. No new motion, no substituted model.

## Original source technique
- Original native Blender capture of `form.py` trunk lamella closure and `_shared/skinning.py` sweeps via actual Surface.grid calls, with native Blender oracle position/UV/color arrays. Per family: 94 lamella grids, 36 sweeps, 13,570 source verts. All 42,603 exported raw fallback Osteoderms verts across four map to these real source shapes (nearest actual source <=0.000137 original model units).
- JS source equations reproduce all native source positions <=3.815e-6 source component units, UV exact, source colors <=2.981e-8. Parametric grid normals use angle-weighted source faces. Exact signed lattice residuals restore original W10 fallback POSITION/NORMAL/UV/COLOR bytes, no fallback rows remain. Skin joints/weights remain stored exactly from the approved donor. Except for these stored weights and original export triangle indices, complete source scute/lamella/sweep geometry is generated. Do not claim original export topology or weights procedurally reconstructed.
- W10 existing scute source field values unchanged. New bit-plane transform of 16 exact 32-bit source columns, monotone start delta and XORs of other fields, restores original source spec verbatim. (No precision reduction). `codec.mjs` reconstructs complete prior W10 map bytes, then original W10 engine reconstructs identical six exported attributes. All W13 hydrated views and rig, accessor, material, mesh and animation metadata exact.
- Packed source fallback plus all original generated map fields now compressed Zstd19. Source extra grid descriptor separately deflated. Original source spec XOR byte planes Zstd19. Compare full standalone HTML bytes including workers, engine, all data and original clip payload.
- No complete full-flight/self-collision/new variant collision proof; comparisons preserve existing W13 geometry and deformation, including original Sail correction fields. Physical iPhone not tested. Goal <500,000 byte standalone not attained.

## Reproduce
Use exact W13 reserve `libfile_8079460382e48191bd23994d3503a34f`, SHA `882c1ab36393078f97265bd18839656db93685f27f8c2d807309815047a8308f`. Verify all 590 manifest entries before W14. Preserve W13 and older donor files. Working paths are sibling directories `w10`, `w12`, `w13m`, `w14` under reserve root. Recreate symlinks `w12/proc-models -> ../w11/proc-models`, `w14/proc-models -> ../w13m/proc-models`, `w14/upstream -> ../w9/upstream`, `w14/qa/three -> ../../qa/three`, `w14/qa/meshopt_decoder.mjs -> ../../qa/meshopt_decoder.mjs`. Previously pinned exact Three0.160.0, Meshoptimizer0.25.0, esbuild0.25.12, fzstd0.1.1, Blender4.3.2.

```bash
cd w14
python materialize.py
node verify_spec.mjs
node test_negative.mjs
node hydrate_node.mjs
node verify_decoded.mjs
node validate.cjs
# Actual native source re-capture and independent oracle (optional regeneration)
blender -b --factory-startup --python capture_scutes.py
node extract_legacy.mjs
python mapping.py
node test_source.mjs
node pack.mjs
python pack_maps.py
python specpack.py
node verify_spec.mjs
python record_payloads.py
# Prefer materialize.py for exact published reserve bytes.
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline-scute-worker.mjs --bundle --format=iife --minify --outfile=offline/scute-worker.bundle.js
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline/runtime.mjs --bundle --format=iife --minify --outfile=offline/runtime.bundle.js
for n in Ironback Needlewing Crownback Reedclaw; do python offline/build.py "$n"; done
node qa/verify_full.cjs
node qa/verify_armor.cjs
for n in Ironback Needlewing Crownback Reedclaw; do node offline/verify.cjs "$n"; done
node offline/verify_auto.cjs
```

Full accepted source data/graph: see `proof.json`, `recipes/receipt.json`, `capture/source-proof.json`, `capture/mapping-proof.json`, `decoded-proof.json`, `qa/full-proof.json`, `qa/armor-deform-proof.json`, offline receipts, validator and negative controls. Source recipe b64 chunks are an exact copy of accepted packed byte streams, materialize with SHA guard.
