# ART79 · metric luminous particles, rejected after one correction (NEEDS_REWORK)

**This is a negative result and a useful tested method, not a new PASS.** Exact current owner target is Veil8 SHA `640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a`. The accepted Veil8 remains untouched; neither R1 nor R2 is accepted, published or included as game HTML here.

## Scope and useful technical findings

Donor Abyss source uses actual .038-size particles and shared perspective attenuation; adapt that mechanism to the existing 140 original moving teal motes only. Preserve original point source data, trajectories, time/brightness and projection, depth test/additive blending, all previous game effects, all gameplay and environment identity. The new stable per-ID metric core ranges .0264–.0494m (median .03984), projected with actual framebuffer height and depth. A separate art-directed luminance halo, not the physical core, uses continuous true clip-center evaluation and a conservative raster envelope to reduce subpixel energy snapping. CPU 32,400 subpixel trials worst .812% energy swing; actual source point Float32 buffer SHA pinned, source projection and frame time identical. GLSL compilation/link in Mesa clean and point range1–256 (candidate raster max19).

R1 SHA `21113fda76b83b092ef8fe6134ef740e77cea6881a3b1b37dd3f344812be4831`, 38,171 B, failed: old route lacked an isolated visible near-depth (<25m) source in landscape; actual median particle-only green energy at the same 120-frame source route was only .197984 of the baseline, below predeclared .35. Excellent measured temporal stability does not cancel the visibility failure. See [rejected-r1.json](rejected-r1.json).

R2 SHA `9c6ec4a935934a63c8f5e12870c496f22d67ed9d59111793068a5627518ec417`, 38,175 B, allowed one visual correction only: halo diameter ×1.55 by changing .115+.070*seed to .17825+.10850*seed; physical core and trajectory unchanged. Original 8 captures and 120-frame metric route were rerun unchanged. A separate actual mouse/touch orbit after the original temporal route exposed real nearby existing motes instead of inventing new emitters; criterion <25m unchanged. Additional near evidence: source clips at 17.30 and 21.68m (landscape) and 22.31m (portrait) contributed actual green energy, same actual pose between variants.

Native Chromium software actual 640×360 and 390×640 touch emulated: 16 exact baseline/OFF +16 exact ON/strict-Lint pairs; exact actual point upload hash, actual projection matrix and time, game states and previous independent reON; actual 11,897 draws each, zero candidate warnings/errors/HTTP; zero changed pixel outside independent actual old/new particle raster union over all16. At near checkpoint 189/102 pixels changed ≥2 RGB L/P. Real isolated temporal tracks 46/289 samples, 45/283 adjacent pairs, actual model energy p95 residual .942%/.461%, adjacent normalized step p95 .983%/.633%. These are scoped actual selected visible high isolated source tracks, not all-particle full-weather proof.

**R2 remains rejected:** landscape actual median green energy 2,230 vs baseline 7,690 = .289987, below unchanged .35; portrait ratio 1,543/1,938=.796182 passes that particular check. Do not average the two to claim success, change threshold, pretend alpha support means visible energy, or claim hardware phone/FPS. No third correction in this task. See [rejected-r2.json](rejected-r2.json) for full nonpassing receipts. R1/R2 full private native data are retained separately with hash references; no copied game source, generated HTML, screenshots or private point positions uploaded.

Future work (separate task only): retain true core and anti-aliased integral but evaluate calibrated photometric energy conservation rather than blindly growing sprites. Validate both actual orientations and same real source route with the original visibility guard; near/far coverage, no unexpected temporal pop, depth/occlusion, old scene readability and no unrelated pixel changes remain required. ART79 will remain NEEDS_REWORK until a real new pass meets all gates and separate artistic review.

## Reproduce negative

Use exact authorized Veil8 HTML, donor inputs and prior ART47 native source receipt. No internet game service calls. Dependencies Python, Node, Pillow/numpy/Playwright/native Chromium, pinned official MIT WebGL-Lint 1.11.4; optional local Mesa EGL/GLES. All capture outputs stay private.

```sh
python build.py /authorized/Veil8.html /isolated/run/Veil9.html
node cpu.cjs /authorized/a1/main.js /authorized/a2/main.js /authorized/a3/main.js /authorized/a4/main.js ../source_inventory.json /isolated/run/build.json /authorized/Veil8.html /isolated/run/Veil9.html ../ART47-veil-r8/native-raw.json > /isolated/run/cpu.json
python mesa-compile.py /isolated/run/Veil9.html
python check.py --base /authorized/Veil8.html --candidate /isolated/run/Veil9.html --chromium /path/to/chromium --lint /path/to/webgl-lint.js --pre pre.js --out /isolated/run/proof
# strict rejected outcome is expected; no PASS receipt
cp points-from-source.cjs /isolated/run/
python receipt.py /isolated/run /authorized/Veil8.html
python negative-verify.py
```
To recover the exact rejected R1 test HTML privately from exact R2, reverse only the two halo coefficients using reproduce-r1.py; never replace the accepted target. Replaying R1 with no orbit supplements and original kernel is represented by its recorded scope; no claim of a new R1 pass. 
