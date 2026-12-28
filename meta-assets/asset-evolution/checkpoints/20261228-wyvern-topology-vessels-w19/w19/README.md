# W19 CPU candidate, native HOLD
Original MIT Tailfin wing membrane vascular/scar strokes from W8 q16 source-pinned replay, 10,839 original ordered strokes, 4 panels. W17 accepted and W18 CPU candidate unchanged. 10,687 stroke start coordinates match earlier endpoints; encode actual reference distance (max 63), relative endpoint offsets, radius residual against referenced branch endpoint, source-derived pigment weight prediction plus signed exact residual. All channels preserve exact q16 source tuple order and bits. Byte planes + Zstd19. No new vascular generator, motion, or texture downsampling; prior q16 artistic approximation remains exactly preserved.
Actual 140,907 source bytes decoded byte-exact; 84,833 old deflate to 37,975 B Zstd. Real source procedural texture output (1792x1792) albedo, normal and roughness each 12,845,056 bytes SHA identical. Worker only changes input transport; runtime restores exact q16 bytes before executing previous unchanged texture generator. W18 geometry and all model payloads unchanged. Full four HTML candidate 5,299,059 to 5,071,111 B; each 1.24–1.33MB. Seven negative codec controls. No physical iPhone, native browser, or full game verification yet. Target <500KB remains open.
Rebuild from exact W18 CPU candidate with W17 original reserve:
python pack_vessels.py
node verify.mjs
node verify_material.mjs
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline/runtime.mjs --bundle --format=iife --minify --outfile=offline/runtime.bundle.js
python build.py
node verify_embedded.mjs
Only after authorized exclusive Chromium RELEASE run native W18 first (still HOLD), then W19 offline/verify_pairs.cjs, instrumented diagnostic runtime and verify_diagnostic.cjs, manual and cold workflows. Do not publish as accepted until gates complete. Preserve previous reserves. Native code supplied but unrun.
