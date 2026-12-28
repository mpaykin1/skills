# W21 CPU candidate — actual original dorsal osteoderm record generation (native HOLD)

MIT Tailfin original source form.py armor() first loop, native capture from W10 pinned 905a6323d50ffa571c5c6c0ee0d68885c08521a6. Reuse prior W12 exact source body core/trunk; reproduce Python Random(125) MT19937 and exact loop order. Generates 1,067 source records per family (4,268 total), 16,057/17,072 fields per family literal predicted bits; all remaining prefix fields require only signed residual <=8 ULP, max float error 5.96e−8 before residual. Original remaining 820/850/812 records retained via W14 XOR byte planes. Original source spec byte-exact after residual; CRC32 oracle fail closed. Actual W14 geometry decoder and actual embedded W21 worker both independently decode positions, UV, colors, normals, joints and weights byte-exact for all four. Not new art or motion; prior source approximation unchanged. W20 runtime/bootstrap and all other data literal unchanged.

Source spec packed 273,526 to 102,660 B; new worker gzip +1,350 B/model; complete four actual HTML 4,991,751 to 4,788,317 B (203,434 B saved). 24 malformed controls rejected. Browser/hardware not tested, particularly cross-engine float math may fail closed at CRC source oracle; do not claim physical iPhone. 500KB remains open.

Rebuild exact accepted W20 plus prior reserve:
node compare.mjs
python pack_armor.py
node verify_armor.mjs
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline-scute-worker.mjs --bundle --format=iife --minify --outfile=offline-scute-worker.bundle.js
python build.py
node verify_embedded.mjs
Candidate HTML generated only in /tmp/w21-candidate due disk. Exact proof retains SHA. Exclusive Chromium RELEASE only: offline/verify_pairs.cjs, offline/verify_diagnostic.cjs, per model offline/verify.cjs and offline/verify_auto_compare.cjs. W20 last accepted remains intact. Do not publish prior to native gate. Inspect_skin/skin_encode/scute_spec_bench are exploratory rejected alternatives; no new stream edits.
