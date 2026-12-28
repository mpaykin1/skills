# W22 exact joint archive transport for MIT Tailfin wyverns
**Accepted W22 lossless transport vs exact W21 native baseline.** Exact W21 standalone inputs required. W21 authoritative parent PR #433, commit 80a3d92853b6e8b8d01b2d6ccb5436fd6f1e03e9; W21 reserve remains unchanged.
 
W22 does not modify the model, authored animation, atlas, material, UV, inverse bind matrices, skin weights, morphs, animation times, or runtime JS. The original W21 asset's prior approximation remains the baseline (no claim of parity to the original unrestricted high-poly authoring model). The W22 change is exclusively lossless **transport**: pool the exact decoded bytes from eight zlib payloads, seven gzip worker scripts, one gzip metadata payload, and the unchanged runtime JS into one Zstd22 frame. The nine existing Zstd model streams and recipes stay literally identical; do not recompress or quantize the remaining geometry.
 
Browser loads unchanged existing fzstd bootstrap. Verify compressed archive bytes against Base91 length and CRC, decompress once, verify every 16 raw job lengths, slot bounds, uniqueness, CRC, and final runtime length/CRC, then reconstruct standard stored DEFLATE wrappers and invoke the exact unchanged runtime. Stored wrappers deliberately differ from the prior *compressed* wrappers; the decoded raw bytes must match bitwise. Preserve original key ordering and the prior public browser model interface. No new npm, external HTTP, model generation, randomized detail, or music. Wrapper CRC32, ISIZE, and Adler32 are calculated from source content. Temporary restored wrapper cost is measured, not claimed as memory or startup optimization.
 
Rebuild with Python zstandard + prior exact W17 `pack.py`: 
```sh
export WYVERN_RECOVERY_ROOT=/path/to/exact/recovery
python build.py --source /tmp/w21-candidate --output /tmp/w22-candidate --pack-module "$WYVERN_RECOVERY_ROOT/w17"
node verify.mjs
```
Actual Node VM executes the produced HTML bootstrap, checks all canonical data segments, verifies restored wrappers through both native DecompressionStream and Node zlib, and independently probes bad alphabet/CRC/length/manifest fields. CPU proof is not a visual pass. Run native fixtures only with an exclusive browser slot:
```sh
node verify_pairs.cjs
node verify_diagnostic.cjs
node verify_cold_manual_combined.cjs
```
The native source/candidate pairing uses fixed 512×512 camera and pose, plus 24 diagnostic macro pairs, 16 original clips, 3,288 exact source 120Hz pose groups, real touch orbit/pinch, 390×844 portrait and 844×390 landscape, cold normal offline autoready, JS/WebGL errors and HTTP count. Set WYVERN_RECOVERY_ROOT to the exact W16/W19/W20/W21 recovery root; CHROMIUM_PATH optionally selects the actual Chromium executable. The exact W21 source HTMLs are expected in /tmp/w21-candidate; rebuilt W22 output is /tmp/w22-candidate. No physical iPhone, cross-engine Safari or FPS claim from software Chromium alone.
 
Measured standalone bytes: 4,788,317 → 4,689,868 (−98,449, 2.06%). The <500,000 B per model goal is still open. Rejected alternative: exact sparse-row morph transport gave only 10,539 compressed bytes across all four before new decoder overhead; not shipped. No artificial texture closeup invention, threshold widening, or substituted motion.

Native outcome: all96 actual rendered normal pairs match fresh/frozen W21 byte-for-byte; all24 diagnostic macros and3288 actual source120Hz motion groups match W16 and W21; all16 authored clips, 4 real touch orbit/pinch and both orientations, 4+4 normal cold portrait autoready, no JS/WebGL errors or external HTTP. The previous W21 reserve is retained.
