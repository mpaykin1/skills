# META source armor lab: Final Boss procedural character intake

Source-authorized isolated visual module, not a full game or global style replacement.
Upstream exact commit c9f55dc93d35901344ebe741465439449667f297,
https://github.com/katherinebernstein/final-boss, MIT © 2026 Katherine Bernstein.
The original README explicitly grants game source/data/build/test/docs, excludes PNG
artwork and MP3 recordings. The nine included JS files are exact source blobs; no
PNG/MP3 artwork, music, audio, screenshots, built HTML or other source game assets
were downloaded/reused. Own rendered proof PNGs are generated in this pilot.
Three.js 0.180.0 and esbuild 0.25.12 match original lock integrities. MIT notices
included in actual exported HTML. No third-party game media or exact lip-sync.

## Rebuild
```sh
npm_config_cache="$PWD/.npm-cache" npm ci
node build.mjs
```
Local `proof/META-Armor-Lab-Packed.html` is standalone file://, no network, browser
DecompressionStream gzip and inline code. If the host lacks this API or blocks
dynamic inline code, open the exact source compact build rather than claim support.
HQ preserved. Every actor is generated at runtime from original authorized meshes,
loft/ridges/plates, shader pigment, cloak folds, ornamental source variants. Two
real source armor configurations + one knight + one valet. Shared engine
minification and gzip only; no geometry/texture simplification, no new motion
created, no rig compression claimed. Source built-in poseBoss/poseKnight/
poseButler/walk sampled with diagnostic inputs; these are procedural controls,
not new licensed clip exports or full game motion/contact pass. Capes remain
original source vertex shader; preserve source coordinates, hierarchy and shader.

Tap a character to orbit/zoom, tap again to return. The automatic diagnostic
presentation cycles source pose controls. All four models are a separate stylized
technical demonstration, not approved Eldermere-like final graphic quality.
No game altered. Physical iPhone and hardware FPS unverified; no full collision/
ground contact or glTF export. Do not bring source authored fictional character
design into a game unwillingly; use generic techniques or independent own art as
appropriate. Exact source output is authorized code-derived demonstration only.

## Actual QA
Run `check.cjs`, `check-packed.cjs`, `check-motion.cjs` with Playwright and an actual
Chromium binary; set PLAYWRIGHT_MODULE and CHROMIUM_PATH to the environment paths.
Compare source vs candidates with `compare.py` and inspect real frames. No fake
passes if the browser is unavailable. Need real body contact/stance and material
approval before adopting assets as production game characters. Preserve user
exclusions and all previously accepted characters.

## Verified result (28 Dec)
Four actual code-generated source actors: 319,053 position vertices and
121,617 indexed triangles counted by actor (shared garment geometry counted
per actor); 11.56 MB source attribute/index memory (not a runtime memory
measurement). Frozen source transform states across 7 diagnostic modes,
121 timestamps each (3,388 actor-time samples) exact. 40 actual source/candidate
PNG pairs byte-identical, 4 actor motion comparisons changed real pixels,
all four actual tap selections in both HQ and packed landscape, actual
portrait/landscape selection and exact return, no JS/GL/HTTP.
HQ 1,807,741 B → packed 275,108 B (84.78% file reduction), whole four-
actor standalone HTML including renderer and original source procedural
poses. Compact unpacked 757,748 B. This is not the separate Tailfin
wyvern 500KB goal or a finished production skin export.
