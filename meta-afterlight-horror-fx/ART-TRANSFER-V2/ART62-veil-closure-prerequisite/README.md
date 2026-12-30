# ART62: native geometry closure prerequisite, not a bevel PASS

Exact authorized Veil8 source SHA-256
640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a.
Separate candidate Veil9-Closure SHA-256
a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4
(36,379 B, +233 B). No game HTML, original media, source buffers, raw camera/world
positions, or private source files are included in this route.

## The source-specific repair
Only the actual existing decorative metal-like pillar function is changed. Weld
the two source boundary rings (first occurrence for numerical seam), correct
triangle winding while retaining all original side positions, original face
diagonals, authored normals and colors, and add outward top/bottom fan caps.
Each cap's rim sector uses its existing side material color. No new primitive
substitution, shader, world transform, collider, movement, gameplay or terrain
change. Local AABB exactly unchanged. The original 12 open edges and 12 inward
faces are corrected; the resulting 24-triangle connected oriented convex
manifold has Euler 2, 0 degenerates and positive volume 0.7956608397269528 m³.
Only seam roundoff ≤8.573e-17 m in original side positions; all 12 side
normal/color pairs exact. Four negative controls reject missing, flipped,
duplicated, and displaced seam triangles; 1728 convex half-space evaluations.

## Native scope
Chromium 143.0.7499.0 SwiftShader, actual WebGL 2 and pinned upstream WebGL Lint
SHA-256 17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d.
12 real route captures per orientation, 24 source/OFF exact pairs, 24 ON/Lint
exact pairs, 24 source/candidate depth and cap masks. OFF replaces the actual
identified GPU geometry buffer and draw count with the source values; it is not
a static image. All 4 previously verified artistic effects are independently
OFF/reON with exact return. Real keyboard/touch, camera, collection, jump,
pause/resume and explicit input approach route; no gameplay writes. 19,901
strict draw calls per orientation, 0 JS/HTTP. Source baseline emitted 4 native
ReadPixels stall diagnostic warnings (not runtime faults).
Original visible side pixels exact 39,726/39,728 landscape and 33,632/33,636
portrait; remaining six single pixels Δ1 only. New caps changed ≥3 RGB on
1,961/1,503 pixels. All ≥3 changes exclusively in actual cap masks, any changes
outside source/candidate pillar union = 0. Near and far visible caps verified.
First measurement attempt used a separate read after compositor presentation,
which could return cleared data; discarded as a capture-harness error, not a
geometry failure. Final approach captures read pixels synchronously in the
same native render task without preserving the drawing buffer.

## Remaining actual defects, not concealed
ART62 is **NEEDS_REWORK**. This is a closure prerequisite before a real bevel;
no bevel, aesthetic approval, full game, physical iPhone or collision pass.
Both orientations demonstrate actual input can put the orb center into the
unchanged source pillar in 4/128 frames (closest horizontal center distance
0.925 mm). Actual movement uses terrain-only collision. Independently, 25
source cell origins/596 drawn sites tested: 226 sites have samples >3 cm
above actual triangulated terrain; 207 sites have samples >3 cm below (max
existing gap/penetration .5 m each); 34 footprint probes without terrain.
Do not silently change gameplay or hide these existing contact faults. Preserve
this candidate only as reserve; next distinct source-bound contact/placement
repair needs its own measured controls, then true bevel with collision checks.

## Reproduce privately
Use authorized exact Veil8 and prior accepted private ART47 native proof path.
Do not publish those files or the outputs. With Python + Playwright, Node,
actual local Chromium, pinned WebGL Lint, numpy and Pillow:
```sh
python build.py authorized-Veil8.html private-out
node cpu.cjs authorized-Veil8.html private-out/Veil9-Closure.html private-out
python check.py --base authorized-Veil8.html --candidate private-out/Veil9-Closure.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out private-out/proof
python receipt.py private-out authorized-private-ART47-proof
python receipt-verify.py
```
CPU topology checks are independent from native rendering. The readback verifier
checks the measured aggregate receipts and exact status chain; only private
native reexecution can independently remeasure real pixels. No 100-direction
ART count increment and no change to the distinct 85 A02 criteria.
