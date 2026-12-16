# META RETRO PIXEL FUSION — native texture + GPU material

This module lives in the existing game-style-forge skill, not a second skill registry.

Authentic MIT source snapshots (unaltered, with upstream licenses):
- PIXATTO 1.9.0: https://github.com/vorvek/PIXATTO/tree/617ae3293ded03cf74c6798220f0172bf0a57cc5 — CPU image-processing core and headers, not its full SDL desktop app.
- ps1ify: https://github.com/rodriabregu/ps1ify/tree/c13f2fa82e8da92e06582a75042001527710bbe8 — original Three.js material shader; not the full application. Upstream targets Three r184. Host version must be validated.
- Retro Pixel Engine: https://github.com/Stuyk/retro-pixel-engine — public source but no verified reuse license. No code copied; general pixelation, palette and grading concepts independently covered by PIXATTO.
- Puck's Pixelizer: no verified open-source release; not bundled.

Build with CMake and C++20 (no SDL or network needed for the native subset):
```sh
cmake -S . -B build
cmake --build build --config Release
python3 retro.py input.png candidate.png --binary build/retro --block 3 --mode riemersma --colors 32
python3 retro.py original.glb candidate.glb --binary build/retro --block 2 --mode blue-noise --colors 48
```
Python image IO uses an existing Pillow installation. On Windows use the actual build/Release/retro.exe path. The native program accepts raw RGBA and fixed palette .hex. All 24 upstream dither modes are exposed, including none. Generated palette is per texture; pass a single shared .hex palette for coherent materials or animation sequences. For animated content keep seed, pixel phase and palette fixed across frames, preserve frame timings and check alpha silhouette. GLB appends separate baseColor images/samplers, preserving original texture references for normal/roughness/metallic/emissive/AO and other slots; original geometry, skeletons, nodes, animation accessors, and binary payload are retained. This intentionally increases the candidate GLB until unused resources are safely pruned. Unsupported compressed or external image sources are skipped; no claim of support. Alpha-bearing materials skipped by default. Native alpha reconstruction averages source alpha per block when explicitly enabled.

Three.js integration: import retroMaterial from runtime/retro.ts, feed a MeshStandardMaterial whose baseColor map comes from the native GLB or PNG, then assign the returned clone to a deliberately selected mesh. The upstream shader provides vertex snap, affine UV, color quantization, Bayer, flat shading and distance fog. Never enable jitter/affine by default on protected animated meshes, UV atlases or traversal silhouettes; the wrapper refuses known conflicting shader/UV transforms. For baked palettes use high colorDepth and disable runtime Bayer unless specifically desired; avoid double quantization. In native Atlas WebGL2 adapt the effect only after parity validation; this module is not a native Atlas port.

Additional original upstream settings (grading, palette matcher and block modes) remain available in the C++ header for controlled integration. The CLI currently exposes pixel size, color count, palette, dither strength/mode, and seed; desktop video pipeline, geometry reduction and full export UI are not included. Preserve originals, verify glTF and actual rendering in host before accepting. No installation or rendering is implied by source publication.
