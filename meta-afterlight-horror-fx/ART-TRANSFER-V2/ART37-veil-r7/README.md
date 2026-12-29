# ART37 · third executed transfer — Veil Terraces R7, metal-like ruin fixtures only

Status: **NATIVE_SCOPED_PASS** for the exact target scene and one material class, not the whole ART37 criterion. R4 originally had no physically based metadata. The exact preceding Veil6 renderer already contains the independently assigned ART06 metal-like receiver class 1 on existing hexagonal ruin pillars. That is the only target. Copper/brass/steel visual variation and artistic specular lobes are demonstrated; no bronze, physically calibrated PBR, geometry additions, owner artistic acceptance or 85 A02 acceptance are claimed.

## Reused source mechanism

The four exact owner scene donor artifacts and both worker implementations were verified by source hashes. The worker's actual rust-pipe F kernel differs from the earlier stone R kernel (weights .53/.28/.13/.06; scale factors 1, 2.13, 4.87, 11; seed offsets 0,11,27,43). Reuse its anisotropic 4.2×5.2 / 31×2 / 67×57 metric fields, oxidation threshold and transition masks, with less oxidation bias than original rust-pipe. Tower material markers include antique brass and old copper (a1 RGB #bc9348/#8c4e2c), and the a3 polished brass wear on salvaged load edges (#c29a52), plus roughness differences between worn brass and aging copper. The target adapts these principles to subtle localized accents and tarnish on the existing blue-green legacy ruin pillars. It never turns stone into metal.

A stable per-model world anchor chooses steel, copper or brass variation; the axial streak uses a continuous world projection and exact deterministic 32-bit hash, not a repeating RGB tile. The previously authored ring motif determines exposed wear. Oxide reduces the gloss and tarnish changes the local color; polished rings respond more tightly/brightly to the existing directional and ART06 local light. The original light positions, time, attenuation, collection lifecycle, game state, terrain material and all geometry remain unchanged. Material micro/meso detail filters smoothly with projected metric footprint; by distant footprint 0.3 m/px original color and all specular coefficients are exactly restored. This is a simple artistic diffuse/specular material model, not a calibrated metallic/roughness or reflection renderer.

## Evidence

Exact parent Veil6 SHA `f21d766ba6d378fbfe113105cc139242565e73a61e94137d59587f92f6e1a43d`, 32,214 B; separate candidate Veil7 SHA `d9d75c87552de21a528c8e8f74a1ac2c4a2a4cebcdba12c05e09184ee4f951aa`, 34,706 B (+2,492 B). Ten exact reversible render substitutions recover previous input unchanged. No original user game is included.

- CPU source comparisons: 4,800 against actual donor F functions (hash error 0; unfiltered FBM max error 2.323e−12). Actual ruin placement and original height/hash functions were sampled at three real native route checkpoints: 72 unique anchors (40 steel-like, 19 copper-like, 13 brass-like), 8,208 surface samples, all 8,208 exactly neutral at far footprint. 2,621 strong-oxidized vs 152 polished close samples: averaged roughness .934 vs .438, directional lobe gain .072 vs .501, tighter polished exponent 40.464 versus oxidized 12.702; 10 µm footprint step max color delta .001018. These are CPU math, not real metal optical calibration.
- Exact native Mesa llvmpipe GLSL compilation+link: no errors or compiler logs; all six relevant uniforms active.
- Actual offline Chromium SwiftShader at 640×360 and 390×640 touch-emulated, 11,897 native draw calls per orientation and zero candidate page errors, warnings or HTTP. Each orientation's eight baseline/OFF frames and eight ON/strict WebGL-Lint frames are byte-exact, including live keyboard/touch, first real collection, grounded jump +0.726667 m, pause/resume and exact state/camera.
- Independent native diagnostic renders preserve actual draw order, camera and depth, identify actual class1 triangles, world footprint, alloy family and a separate actual oxide/polish weight frame. Across all 16 captured phases **zero changed pixels outside class1 actual mask**. Near checkpoint ≥3 RGB differences: 3,172 L and 861 P; P95 change near (≤70mm/px) vs far (≥150mm/px) 19 vs 3 (L), 21.85 vs 0 (P). Actual all three families occur across both routes (not necessarily each frame). Strong oxide changed pixel-samples counted over eight frames: 5,792 L, 2,918 P; strong polish: 1,995 L, 1,571 P. These are actual visible pixel-samples over time, not unique objects or distinct pixels across time.
- Same-time new metal OFF is pixel-exact old scene; reON exact. Old stone independently OFF affects 78,961 L and 99,908 P pixels >=3 outside metal; zero changes in metal; stone reON exact. Prior ART06 first-source negative changes 7,769/24,554 pixels and reON exact, first real collection changes its emitter flag from 1 to 0. No force-writing player/game state.
- No phone performance claim, no geometric upgrades, no full PBR, no independent artistic owner acceptance.

## Reproduce without publishing
Source donor and exact original Veil6 must be obtained from the owner's authorized file storage. No game HTML, private artifacts, images, captures, credentials or browser binary are included here. Dependencies Node/Python, Pillow, numpy, Playwright+native Chromium, optional Mesa EGL/GLES; test pins official MIT WebGL Lint 1.11.4.

```sh
python build.py /authorized/Veil6.html /isolated/run/Veil7.html
node cpu.cjs /authorized/a1/worker.js /authorized/a2/worker.js /authorized/a3/worker.js /authorized/a4/worker.js ../source_inventory.json /isolated/run/build.json /authorized/Veil6.html > /isolated/run/cpu.json
python mesa-compile.py /isolated/run/Veil7.html
python check.py --base /authorized/Veil6.html --candidate /isolated/run/Veil7.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out /isolated/run/proof
python receipt.py /isolated/run
python receipt-verify.py
```
The last command verifies the stored readback receipt and hash relationships. The recorded native pixel-count measurements require independently replaying with authorized inputs and frames to remeasure. Every future adaptation needs its own real matched frames and gameplay evidence.