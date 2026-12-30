# ART47 · fourth executed transfer — Veil Terraces R8

Status **NATIVE_SCOPED_PASS** for direct world-height/distance atmospheric separation on this exact target only. User artistic acceptance pending. No general fog volume renderer, water optics, true multiple scattering, complete donor appearance or A02 criterion acceptance.

## Why the route is source-derived

The exact four donor sources are hash-pinned. Tower shore silhouettes (a1/a3) use real far-world depth contrast; Abyss a4 uses actual deep rock silhouettes; A02 a2 uses a metric air-path density `.026*exp(-h/1.06)` with an exact analytic exponential integral for the near basin and bounded midpoint samples elsewhere. It explicitly combines optical attenuation and in-scattering once, rather than placing a global filter.

Veil7 has an authored distance-only fog. Transfer the nonduplicate height-sensitive direct segment integral, extended to crossing the target's low-terrace datum. The new height density uses .65m datum and 1.75m scale adapted to its actual terrain; distance gate smoothly starts at 18m and completes at 36m. The earlier distance-only optical depth is adapted into one transmittance, not fogged a second time. Keep old blue-green air palette, add modest cold radiance for distant low receivers while preserving distant outline contrast. All environment pixels ≤18m and every non-environment draw (player/crystals, sky, particles) retain authored output. Source geometry, physical route, controls, camera, light emitter life, stone and metal effects remain as before.

## Deliberately retained negative R1

Native R1 `d0f4ab1c96b8794f1db060d3baf633d14e15330d54f3a810e7ddac9a426c7391` was rejected: although its A/B changed only eligible surfaces, real landscape mid-phase far silhouette contrast was 12 against baseline 18 (66.7%), below **predeclared 70%**. See [rejected-r1.json](rejected-r1.json). Preserve the rejected source as a separate private checkpoint and raw receipt. R2 changes only the incremental radiance vector from (.010,.027,.034) to (.0068,.01836,.02312) = 68%; exact original transmittance/height/distance formula and every gate untouched. The verifier was changed only to the new candidate hash. Do not count R1 as a pass or weaken future thresholds.

## Exact actual R2 evidence

Exact parent Veil7 `d9d75c87552de21a528c8e8f74a1ac2c4a2a4cebcdba12c05e09184ee4f951aa` 34,706 B; separate Veil8 `640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a` 36,146 B (+1,440). Five pure renderer replacements reverse to original exact bytes. The approved native candidate still has pending artistic review.

- 1,600 mathematical comparisons to actual A02 analytic donor expression exact 0 error, 1,600 independent 4,096-midpoint reference segment integrals with max6.68e−8 error (actual below/above/crossing paths). Actual original terrain sampled at the previous eight real camera states: 50,843 points; all 3,210 near samples exactly protected; 18,729 middle and 28,901 far samples changed. Fully adapted transport retains ≥.12 incoming light fraction, versus authored old minimum .07. 1mm continuity max .000380. Same-distance low/high height controls differentiate integrated layer, not scene distance alone. CPU only.
- Exact Mesa GLSL linked, no logs, all seven relevant uniforms active.
- Native offline Chromium SwiftShader at real 640×360 and 390×640 touch emulation. Every orientation 8 matched baseline/OFF and 8 ON/strict WebGL Lint framebuffer pairs identical byte-for-byte; 11,897 draw calls each; zero candidate warnings/errors/HTTP. Exact camera/game state eight checkpoints, real forward movement, first collection and grounded jump +0.726667m, pause/resume.
- Independent native class/depth/height mask and separate actual optical layer diagnostic preserve real source draw order, depth and game/camera. Across all sixteen image phases, **zero altered pixels outside eligible world environment >18m**, also no changed foreground. Near checkpoint 104,911 (L) and 122,287 (P) protected environment pixels exactly equal. Real middle/far ≥3 RGB visible changes: 2,097 / 7,683 L and 3,331 / 14,184 P. Native P95 differences near→middle→far 0→2→4 (L), 0→3→5 (P); actual 19/18 visible equal-distance bins show lower receivers integrate more low-layer density than high ones. Actual fully adapted transport min .1215686 (8-bit diagnostic).
- All 16 far-silhouette boundary guards passed fixed≥70%: minima 77.8% L, 76.5% P. Exact R1 failed phase now 14/18 = 77.8%; no threshold relaxed. The silhouettes and environment identity remain visible; subtle rather than an opaque haze.
- New air OFF/reON exact; old metal, stone, and first light independently disabled then reON exactly at same timestamp/camera, with actual prior contributions visible. Old metal OFF changes 3,167/854 ≥3 RGB pixels only on metal; stone OFF 78,515/98,531 on terrain only; first light removal 7,769/24,554. Original emitter lifecycle collection 1→0. No manual game-state mutation.
- Real physical phone/FPS, immersive fully volumetric fog or full aesthetic equivalence not established.

## Reproduction

Use only authorized owner inputs; no original scene files, generated HTML, private data/art, image captures or credentials are included here. Dependencies Python, Node, Pillow, numpy, Playwright Chromium, upstream pinned WebGL Lint MIT 1.11.4, optional Mesa EGL/GLES2. Prior source-only ART37 native receipt is available in the preceding route.

```sh
python build.py /authorized/Veil7.html /isolated/run/Veil8.html
node cpu.cjs /authorized/a1/main.js /authorized/a2/main.js /authorized/a3/main.js /authorized/a4/main.js ../source_inventory.json /isolated/run/build.json /authorized/Veil7.html ../ART37-veil-r7/native-raw.json > /isolated/run/cpu.json
python mesa-compile.py /isolated/run/Veil8.html
python check.py --base /authorized/Veil7.html --candidate /isolated/run/Veil8.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out /isolated/run/proof
python receipt.py /isolated/run
python receipt-verify.py
```

Readback guard checks stored measurements and source/hash relationships; regenerate on authorized private input for independent pixel remeasurement. A future target requires its own real matched masks and protected state proof.