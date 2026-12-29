# Atlas-style exact source pillar batching — no visual loss

Exact authorized Veil11-Contact SHA-256:
718af707cceb2a748904cc50a0d1fb66e133011e26956af717c979c4bd3d90dd.
Separate Veil12-Batch SHA-256:
630d8fece5f6f4b0e7e078e46bb061c32cf3c5ae116501f85a26053be11129e7
(56,159 B, +3 bytes). No owner game, source buffer fixture, raw coordinates,
media or private proof images included.

## Actual source-preserving one-draw route
Each supported/partial real site now uploads one combined VBO: first exact
54 original upper vertices, then actual source lower-extension/cap vertices.
Per-site original profile and instance transform unchanged. Vertex shader
gl_VertexID<54 restricts the existing contact clip to the source upper group;
lower group never clipped. Fragment shader, closed ground geometry and
player collision/move source exactly unchanged. Unsupported source sites
use the previous closure unchanged. No added shape, global treatment or
material approximations.

CPU executes old/new actual cache functions over596 source sites:594
combined,2 original fallback;32,076 upper/76,110 lower vertices exact by bytes,
57,024 profile floats exact. Expanded finite4017 sites:3999 combined/18
fallback,215,946/508,068 vertices exact,383,904 profile floats exact. Guard
protects56,142 actual lower side vertices; 1907 wrong-cutoff witnesses,
negative altered-prefix rejected. Actual cache repeat hits and destruction
checked, at most24 site buffers plus static closure. Mesa GLES compile/link
actual shader clean. Candidate +3 bytes.

## Actual native proof, not FPS
Chromium143.0.7499.0 SwiftShader, WebGL2, upstream Lint pinned SHA-256
17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d.
Both orientations: actual draw calls39,227→27,731, savings11,496 (29.3063%).
Actual split OFF draws the original two groups from the combined VBO with
the appropriate source clip modes, restoring all11,496; no saved image.
36 source/split pairs,36 source/combined pairs,36 combined/Lint pairs all
pixel-identical. All56 prior actual Veil11 frames including effect toggles
exact; all526 prior real contact samples exact, zero body overlap and
minimum conservative clearance .999938mm. First collection, genuine jump,
camera/time/input and prior art preserved. Strict Lint active, zero JS/HTTP/
strict GL faults; four baseline ReadPixels driver-stall diagnostic warnings.
120 unique actual lower upload signatures match each orientation;168
actual combined prefix uploads verified. Actual cache168 create/144 delete/
24 live, peak24.

**Memory tradeoff:** measured route peak for source pillar VBOs only,
including their static closure/upper,120,096→164,808 bytes (+44,712).
This is not total GPU memory or reduced RAM. CPU peak over broader sample
123,336→168,048, same +44,712. The shared upper buffer is eliminated but
exact upper vertices duplicate into per-site combined buffers. No claimed
physical iPhone/FPS improvement. Future shared cell VBO + per-site EBO
could remove this duplication while retaining one draw, but not
demonstrated/enabled here; test separately with exact parity.

ART21 scoped status unchanged; old source6 partial/2 unsupported footing
HOLD and ART62 bevel/ART79 remain open. No new artistic PASS, whole-game
collision approval or 85 A02 change.

## Private reproduction
Exact authorized Veil11-Contact and prior private native contact proof:
```sh
python build.py authorized-Veil11-Contact.html private-out
node cpu.cjs authorized-Veil11-Contact.html private-out/Veil12-Batch.html private-out 2 > private-out/cpu.json
node cpu.cjs authorized-Veil11-Contact.html private-out/Veil12-Batch.html private-out 6 > private-out/broad.json
python mesa-compile.py private-out/Veil12-Batch.html > private-out/mesa-compile.json
python check.py --base authorized-Veil11-Contact.html --candidate private-out/Veil12-Batch.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out private-out/proof
python receipt.py private-out authorized-private-Veil11-proof
python receipt-verify.py
```
CPU derives exact source buffer fixture privately. Do not publish it, actual
source, frames or raw world positions. Python/Playwright, Node, Chromium,
pinned Lint, NumPy/Pillow and Mesa EGL/GLES needed. Readback verifies released
aggregate receipts; independently remeasure pixels only via private execution.
