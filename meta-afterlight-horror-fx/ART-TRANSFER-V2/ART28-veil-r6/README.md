# ART28 · second executed transfer, stone subset only — Veil Terraces R6

Status: NATIVE_SCOPED_PASS **for the existing top-facing stone terrain in this exact WebGL scene only**. The heading ART28 includes brick, stone and plaster PBR; this one material neither demonstrates those other families nor a full physically based renderer. The owner's artistic judgment remains pending. No A02 criterion is closed by this pass.

## Source-specific reuse, not a tint or tile import

All four exact private scene worker SHA pins identified in the parent registry were verified again. a1/a3/a4 are byte-identical; a2's equivalent material subroutine uses different minified names. Their actual masonry/pavement roles combine a 32-bit integer lattice hash, cubic interpolation, metric material frequencies, low/mid/high detail groups, shallow height variation and adaptive surface shading. The common masonry FBM uses .50/.27/.15/.08 and factors 1, 2.17, 4.13, 9.27. In the new renderer those same noise weights and integer mixing constants are retained; world-space detail groups at 1.4, 3.4, 22×21 and 85×83 per metre adapt the donor to a single existing teal stone family. They give broad mineral discoloration, a middle scale, finer grain/relief and tiny pores; no seed changes with camera position, no repeating texture-atlas tile, no external texture. Normal variation is derived from analytic metric gradients, with bounded slope; this is a simple artistic diffuse+specular shader and not calibrated PBR/GI. Full 32-bit integer precision is explicit in ESSL.

Only the `artClass==0 && n.y>.8` original terrain material is affected. The camera-pixel world footprint attenuates each octave smoothly between .20 and .50 cycles/px; at very distant footprints it returns exactly neutral. Keep the original geometry, silhouettes, hue family and authored edge motifs; no geometry or route changes. ART06 source positions, strength, bobbing motion, local light code, previous collectibles, player, pillars, sky and particles remain in original architecture. The old local lights still reveal the new stone.

## Independent evidence

Exact parent Veil5 SHA `9ec2492af78e7d678b18c5e803a265f620972924b973f59d159d2a7d69eea9f6`, 30,023 B; candidate Veil6 SHA `f21d766ba6d378fbfe113105cc139242565e73a61e94137d59587f92f6e1a43d`, 32,214 B, +2,191 bytes. Six renderer-only reversible substitutions reproduce the parent bytes exactly.

- CPU 4,800 comparisons to the actual four donor functions: integer hash error 0, unfiltered FBM max error 7.38e-13, gradient independent finite differences max error 2.94e-8; maximum color gain step 5.96e-7 across sampled cell/chunk boundaries; 1,200/1,200 samples differing at both 24m and 1.42m offsets; filter varying by 10µm footprint changes gain at most .000813; at far footprint 0.5m groups neutral. This is CPU math, not a mobile GPU claim.
- Exact shipped mesh shaders independently compiled and linked in Mesa llvmpipe ES3.2, no compiler logs; all five previously and newly used uniforms active. 
- Native Chromium 143.0.7499.0 SwiftShader real offline game, matched desktop 640×360 and touch-emulated 390×640. In each orientation all 8 baseline/OFF RGBA pairs and 8 ON/strict-Lint RGBA pairs exact. 206 real scheduled frames / 11,897 draws per lint pass; no candidate page errors, warnings or HTTP requests. Native same-time stone OFF restores old view; subsequent ON exactly restores new framebuffer.
- An independently rendered ID/footprint mask uses the actual source mesh draw order, depth/projection, real route and camera in disposable QA-only contexts. It reports red actual terrain pixels, green metric foot size and blue fine-band filter weight; other objects black and particle energy zero for the mask alone. **Zero changed pixels outside actual target stone** on all 16 frame captures. At fixed near checkpoint 78,961/99,908 terrain pixels differ by at least 3 RGB (landscape/portrait). P95 max-RGB difference for near footprint ≤55 mm/px vs far ≥150 mm/px: 12 vs 4 and 11 vs 3. Foreground is detailed, background is deliberately smoother. The 22/m base-band weight was measurably nonzero at 6,116 landscape mid pixels and 30,793 portrait near pixels; this is weight availability, not an isolated fine-grain contrast claim. The 85/m pores are CPU close-distance proof and not claimed visible in ordinary play.
- Actual keyboard and touch movement reaches first collectible 1/6, a visible grounded jump +0.726667m, pause/resume, and exact game state and camera coordinates at all eight checkpoints per orientation. The earlier ART06 single source independent negative and exact reON remain valid (7,769/24,554 pixels >=3), and collection drops that source from 1 to 0; no manual state mutation. 
- No physical iPhone, hardware FPS, complete brick/plaster/PBR coverage, artist acceptance or higher-resolution macro acceptance is claimed.

## Reproduce

Owner-private exact Veil5 HTML and four decoded source workers are fetched from authorized local/Library inputs; no owner games, generated HTML, private source textures/media, image captures, credentials or browser executable are included in this repository. Requires Python 3.11+, Node, Pillow, numpy, Playwright, WebGL2 Chromium, upstream `webgl-lint@1.11.4` pinned in the test, optional Mesa EGL/GLES2 shared libraries for independent compilation. The scripts do not contact game services.

```sh
python build.py /authorized/Veil5.html /isolated/run/Veil6.html
node cpu.cjs /authorized/a1/worker.js /authorized/a2/worker.js /authorized/a3/worker.js /authorized/a4/worker.js ../source_inventory.json /isolated/run/build.json
# save output above as /isolated/run/cpu.json to let receipt.py read the fresh results
python mesa-compile.py /isolated/run/Veil6.html
python check.py --base /authorized/Veil5.html --candidate /isolated/run/Veil6.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out /isolated/run/proof
python receipt.py /isolated/run
python receipt-verify.py
```

The last command is the readback check of the recorded evidence without owner frames; reproduce privately to remeasure pixels. Future projects/environments require their own matched before/OFF/ON/state/depth proofs.