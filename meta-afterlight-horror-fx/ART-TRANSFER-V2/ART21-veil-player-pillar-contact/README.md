# Source-specific player/pillar contact — real native PASS, not all game collisions

Exact authorized Veil10-Ground R2 SHA-256:
7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90.
Separate Veil11-Contact SHA-256:
718af707cceb2a748904cc50a0d1fb66e133011e26956af717c979c4bd3d90dd
(56,156 B, +9,887 B). Source rendering/geometry/materials unmodified.
No owner game HTML, source buffer fixtures, raw coordinates or media public.

## Actual source collider route
The authored animated orb fits the conservative body envelope radius .3625m,
relative vertical offsets -.155/1.33m and 1mm skin. This is verified against
51,840 real source animated mesh vertices, not a generic box. Actual rendered
source hex footprint and top use the exact source instance matrix; the
ground-conformed closed bottom triangles supply the actual piecewise planes.
For side sweeps, intersect bottom triangles with the actor upper height and
use their true planar regions. Continuous circle-vs-convex-polygon edge
offsets and rounded vertex arcs (Minkowski sum), not expanded AABB or
teleport. Actual top and underside contact solve vertical crossings, including
minimum of a real bottom plane over disk/triangle intersection. Separate
bounded site and shape caches; source terrain solver unchanged.

First execute the exact original axis terrain solver on a copy, then sweep
the actual frame displacement. Unobstructed source assignments bit-for-bit
unchanged. Source cell-relative rendered props require actual start/final
rendered cells; the original intermediate axis-order cell was never drawn
and must not create a phantom collider. CPU development found and corrected
that issue and sub-nanometric vertex-normal drift over a cell boundary. At
contact project the remaining displacement/velocity along actual surface
normal. No teleport, microscopic clearance; only bounded separation
for pre-existing overlaps, original checkpoint search verifies real geometry.
WebGL fallback draws no such pillars and retains its original controls.

## Actual measured proof
Source move(dt): 204 ordinary frames exact source/candidate/OFF; old 4/128
center and 8/128 conservative body overlaps now zero; CPU clearance1.01mm.
45-frame sustained contact drift0, slide+1.901m/+2.309m, reverse2.758m,
no penetration across263 actual source route samples and7200 additional
seeded input frames. Actual animated-body mesh51,840 vertex samples.
5m continuous sweep catches source prior-cell pillar before it disappears;
96 actual source polygon sweeps vs independent dense/binary oracle (64
hits/32 misses,max TOI error 3.9e-16). Actual source top and underside
CPU intersections exact; actual height-clipped ground region nonempty
and strictly smaller than full footprint. No native artificial speed/position
injection.

Chromium143.0.7499.0 SwiftShader, actual WebGL2, pinned upstream WebGL Lint
SHA-256 17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d.
Same real keyboard/touch approach/sustain/slide/reverse in both orientations:
old4 center/8 body overlap ->0/0 in526 samples, independent conservative
body clearance minimum .999938mm using actual rendered matrices and the
source .6m ground-deformation bound. Sustain drift0; slide+1.901/+2.309m,
reverse2.758m, max actual frame step .0833333m. 36 native source/OFF exact
pairs, 36 ON+Lint exact pairs, 16 unaffected ordinary source/ON exact
frames and36 previously accepted actual visual/effect-toggle frames exact.
Original GPU upper/closure buffer bytes exact, first collection and
grounded jump +.7267m, state/camera/time exact in respective controls.
39227 strict draw calls each device, 0 JS/HTTP/strict GL faults; four
diagnostic ReadPixels stall warnings from baseline only. No physical phone
FPS claim. Future render batching is separate, not enabled here.

ART21 supported-ground PASS count unchanged; this is a scoped collision
prerequisite. Original6 partial/2 unsupported footing HOLD unchanged,
ART62 bevel and all other game collision checks remain open. Owner artistic
acceptance pending; no 85 A02 change.

## Private reproduction
Exact authorized Veil10-Ground R2 and prior private ART21 proof required.
Python+Playwright, Node, Chromium, pinned Lint, NumPy/Pillow:
```sh
python build.py authorized-Veil10-Ground.html private-out
node cpu.cjs authorized-Veil10-Ground.html private-out/Veil11-Contact.html private-out/QA-Off.html private-out > private-out/cpu.json
node source-buffer.cjs authorized-Veil10-Ground.html private-out/source-buffer.json
python check.py --base authorized-Veil10-Ground.html --candidate private-out/Veil11-Contact.html --collision-off private-out/QA-Off.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out private-out/proof
python receipt.py private-out authorized-private-ART21-proof
python receipt-verify.py
```
The QA-Off source switch is a disposable verification artifact, not gameplay
UI. Keep authorized source/frames/buffers/positions private. Aggregate
readback checks released receipts; actual pixels need private reexecution.
