# Reproduce source-only animation verifier
The package includes only original QA code, derived scalar contact/phase/anchor observations, and MIT-licensed verify source from Blood official v0.0.28 tag with readback Git blob SHA receipt. No owner model/texture/GLB/HTML/image files are included. A real source-specific extraction requires the private authorized Archivist R4 source directory (R4 HTML SHA in receipts/summary.json).
Use Blood 0.0.28, Clang/Lld 19 and an isolated cache/database. The tests vendor verified local package source; no package network checkout required.
Commands from this folder:
- export BLOOD_CACHE_DIR=/tmp/meta-blood-anim-qa/cache BLOOD_DB=/tmp/meta-blood-anim-qa/db BLOOD_JOBS=2 BLOOD_NO_VERDICT_CACHE=1
- blood check --offline
- blood test --engine vm --offline
- BLOOD_TEST_CC=clang blood test --engine native --offline
- blood test --engine vm --offline --seeds 0:64 -k 'caught four'
- BLOOD_TEST_CC=clang blood test --engine native --offline --seeds 0:64 -k 'caught four'
- node parity.mjs (independent JS validator and finite-machine oracle over exact scalar trace)
- Optional authorized re-extraction: R4_SOURCE_DIR=/path/to/private-archivist node export-trace.mjs. This imports exact private source geometry runtime, requires its Three dependency, verifies source HTML SHA, and rewrites derived scalar observations. No raw geometry output.
Intentional negative shrinking/replay:
Never enable this in the default positive suite. Temporarily copy regression-demo.blood.example to regression-demo.blood, run blood test --engine vm --offline -k 'intentional missed floor penetration' --seed 42 --shrink-probes 128. It MUST exit 1. Replay with blood test --replay 'bt1_36_intentional missed floor penetration_42_0_1' --engine vm --offline (must exit 1, same reason 6 != 0). Remove the temporary test file; positive suite must remain green. This demonstrated shrink from actual sample 401/depth 2291um to sample0/depth1um in 21 probes.
Scope: CPU trace and finite abstract phase/ground-contact model only. No visual fidelity proof, no self collision or physical simulator proof, no FPS/performance or physical iPhone claim.
