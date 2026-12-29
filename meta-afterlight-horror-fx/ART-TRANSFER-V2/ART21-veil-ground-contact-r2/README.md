# ART21 — actual supported ground-triangle contact R2

Exact authorized Veil9-Closure SHA-256:
a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4.
Separate combined Veil10-Ground R2:
7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90
(46,269 B, +9,890 B). Previous candidate preserved. No owner game HTML,
source buffers, raw world/camera positions, screenshots or media included.

## Actual geometry and support
The old source places closed metal-like hex pillars by quantized height(center)
although the visible terrain is triangulated. Clip each existing footprint
sector into actual source terrain triangles, weld shared support vertices, and
conform bottom and rim to each plane. Preserve source top, xz, transforms,
material, terrain and gameplay. Validate the closed oriented float32 manifold
per site. Only existing terrain is support; partial terrain holes explicit
HOLD, fully unsupported sites retain original mesh. No new foundation,
fabricated terrain or collider. Fixed deformation bounds .6m/32% nominal
height; excess negative rejected. Max primary .50324m/28.38%, broad .53392m.

Primary 25 source cell origins/596 actual sites: 588 fully supported, 6 partial
HOLD, 2 entirely unsupported HOLD. Old 226/207 sites had >3cm gap/penetration
(1060/909 probes). All 4,138 valid original footprint probes and 155,869 actual
cap plane samples now zero >3cm; source float32 transform max error 2.289µm,
top and topology verified. 34 unsupported probes remain. Expanded finite
169 cell origins/4,017 sites: 3,959 full, 40 partial, 18 unsupported; 27,862
valid footprint and 1,049,195 cap plane tests zero >3cm, float32 max 3.912µm.
Not an infinite-world guarantee.

## R1 reject and exact source rasterization R2
R1 physical mesh correct but **rejected**: changed side triangulation altered
old derivative-dependent material. Landscape upper exact 30,650/32,352=94.7391%
below fixed 99.5%, 65 significant changes outside .6m contact band. Retain
[actual negative proof](rejected-r1/rejected-r1.json) and source route.
No R1 promotion, no threshold relaxation.

R2 retains exact R1 physical arrays at all tested sites. Original 18 side/top
raster triangles retain authored positions, normals, colors and interpolation.
No original lower cap drawn. Clip original source side below actual CPU
piecewise-linear profile *after* prior derivative-dependent material/light
calculations; separately draw real extension only below original base plane
and actual conforming bottom cap. The clipped source upper and actual lower
share y=0 when extended, no overlapping interiors or submerged original rendered
geometry. 594/3999 visual surface equivalence proofs, max area error 2.67e-15m²,
profile f32 <3e-8m, max5 points per side, all36 actual side endpoint mappings.
Mesa GLES compiled/linked exact scoped shader and uniform initialization.
Unsupported sites remain original closure, explicit HOLD.

## Actual native validation
Chromium143.0.7499.0 SwiftShader, actual WebGL2, upstream Lint SHA-256
17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d.
24 exact source/OFF and 24 exact ON+Lint native pairs, 24 independent actual
base masks. OFF draws actual original closure buffer with clip disabled
and skips new lower draw, not a saved image. All 32,364 landscape and 26,924
portrait mutually visible upper pixels exact; all 1,962/1,503 top pixels
exact. Actual foot changes ≥3 RGB 632/1110. Zero any outside pillar union,
zero ≥3 outside fixed .6m band. Prior4 effects independently OFF/reON
exact, real keyboard/touch route, collection, jump, pause/resume, camera,
state/time exact. Strict actual draw calls 28,157 vs19,901 logical source
(8,256 extra real lower calls); cache peak24,144 created/120 deleted/24 live,
no leak observed. Zero JS/HTTP and strict GL faults; four diagnostic ReadPixels
driver stall warnings from baseline mask only. No hardware FPS claim.
Separate future one-draw optimization could keep exact original upper vertices
first, use gl_VertexID to scope clipping, append real lower geometry;
**not demonstrated or enabled here**.

Player-pillar collision remains HOLD: actual original route center penetrates
for 4/128 samples. ART62 bevel NEEDS_REWORK. Owner aesthetic acceptance
pending, no physical iPhone, whole game or 85 A02 acceptance claim.

## Private reproduction
Use authorized exact Veil9-Closure and prior private closure native proof.
Python/Playwright, Node, actual Chromium, pinned Lint, NumPy/Pillow and Mesa
EGL/GLES needed for respective tests. Keep all outputs private.
```sh
python rejected-r1/build.py authorized-Veil9-Closure.html private-r1
node rejected-r1/cpu.cjs authorized-Veil9-Closure.html private-r1/Veil10-Ground.html private-r1 2 > private-r1/cpu.json
# Optional actual negative R1 native rerun:
python rejected-r1/check.py --base authorized-Veil9-Closure.html --candidate private-r1/Veil10-Ground.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out private-r1/proof
cp rejected-r1/reject-r1.py private-r1/
python private-r1/reject-r1.py

python build.py authorized-Veil9-Closure.html private-r2
node cpu.cjs authorized-Veil9-Closure.html private-r2/Veil10-Ground.html private-r2 2 private-r1/Veil10-Ground.html > private-r2/cpu.json
mkdir -p private-r2/broad
cp private-r2/build.json private-r2/broad/
node cpu.cjs authorized-Veil9-Closure.html private-r2/Veil10-Ground.html private-r2/broad 6 private-r1/Veil10-Ground.html > private-r2/broad.json
python mesa-compile.py private-r2/Veil10-Ground.html
python check.py --base authorized-Veil9-Closure.html --candidate private-r2/Veil10-Ground.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out private-r2/proof
python receipt.py private-r2 authorized-private-closure-proof
python receipt-verify.py
```
Readback verifier checks aggregate receipts/status chain. Actual pixels require
private native reexecution; no raw positions, textures, game or frames public.
