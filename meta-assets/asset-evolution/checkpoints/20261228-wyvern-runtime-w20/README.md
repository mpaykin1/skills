# W20 CPU candidate, native HOLD
Exact W19 accepted source runtime transport only; no new geometry, animation, skin, texture, correction or visual change. All model payloads identical. W19 engine script 613,723 bytes literal unchanged; prior gzip 159,235 bytes replaced by Zstd22 139,338 bytes and pinned already-present fzstd0.1.1 bootstrap gzip 3,363 bytes. CRC32 encoded/decoded length and original runtime CRC with actual browser-compatible boot path. The independent Node VM executes actual inline bootstrap and captures inserted runtime script; all four source/candidate byte exact and 16 malformed guards reject. Source SHA 7d487ecc9aff74df3375bbcf47a84e83acbc9743ff6ab1b1203a97fa5f373e9d.
Full four HTML 5,071,111 to 4,991,751 B, 79,360 B saved (1.565%). Actual W19 prior source and all 25 model binary streams unchanged. Physical iPhone and native W20 not verified. Target under 500KB per model open. W14 armor transform and W16 morph byte-plane experiments included as rejected alternatives; no changes to their data.
Rebuild from exact W19 accepted recovery and pinned fzstd/esbuild deps:
../w8/tools/esbuild-local/node_modules/.bin/esbuild bootstrap.mjs --bundle --format=iife --minify --outfile=bootstrap.bundle.js
python build.py
node verify.mjs
After exclusive Chromium RELEASE only: offline/verify_pairs.cjs, offline/verify_diagnostic.cjs, manual offline/verify.cjs all four, offline/verify_auto.cjs. W19 diagnostic and runtime bundles reused byte-identical. Before passing native gate do not publish or update GPT/Git.
