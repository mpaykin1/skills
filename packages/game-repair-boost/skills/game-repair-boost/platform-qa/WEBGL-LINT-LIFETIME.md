# WebGL Lint: continuous instrumentation, not a green game certificate

META GAME REPAIR 1.14.131. Developer-only, source-only; never add the diagnostic library to shipped HTML.
One guarded fix for the existing OSS browser-audit: the game requests its own context; the probe must **not reacquire it** merely to inspect whether lint is active. Pin the exact built upstream JS (webgl-lint 1.11.4 MIT, SHA-256 `17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d`). Inject upstream and the capture shim in a **single ordered init script** before scene programs link. Set a finite 100,000 draw audit budget without turning off any checks. Cache the initial draw function; require that its identity is unchanged before and after the action. Loss, replacement, missing helper, missing evidence or unknown dependency is BLOCKED, never PASS. A positive helper query alone is insufficient. The registered diagnostic is only for HTMLCanvasElement WebGL; workers/OffscreenCanvas need a separate validated path. No renderer or art changes.

## Why this matters
The old audit queried getContext again late. Default 1,000-call limit had removed the hooks; the second call created new empty tracking state while old program objects were still live. On the untouched R4 native Chromium 143.0.7499.0/SwiftShader the recorded method had been removed by draw 1,914, the helper reappeared, and the next draw threw `uniformSamplerInfos is not iterable`. This sequence does **not** establish a game fault; the evidence is a matched clean game and active, bounded lint run. See the exact official upstream package at [npm](https://www.npmjs.com/package/webgl-lint/v/1.11.4) and [project](https://github.com/greggman/webgl-lint).

## What was demonstrated
- Exact, unchanged owner R4, 28,080 bytes, SHA-256 `c71a182be33e11f1cf8ec4df5c72eb63485292c68dc30e430d2a44ad1485f7e4`; the game itself, screenshots and platform credentials are **not** distributed here.
- Desktop 640×360 and touch-emulated portrait 390×640: 38 actual rendering frames, 2,204 successful draw calls each. One context acquisition per pass; no detached hooks, JS errors or HTTP requests. Five native RGBA readbacks in each configuration equal their respective clean baseline byte-for-byte (start, movement, attempted jump, pause, resume). A separate genuine rAF: 25 frames / 1,450 draws in this capture (counts may vary); no scheduling/performance claim.
- **After** each full run, strict invalid-enum / unbound-texture / unset-uniform controls were rejected. Providing the texture and setting the uniform produced exact [21,77,191,255] and [255,0,0,255] control pixels. These intentional negatives are isolated at the end of the measurement; do not count their expected errors against engine health.
- Actual game lint remains **FINDINGS**: R4 looked up optimized-out mesh uniform `time` once and then attempted to set its null location 38 times per fixed run. The game was not edited and warning settings were not suppressed.
- Real input made walking distinguishable from no input. The attempted jump in this moving route did **not** differ from an otherwise identical no-jump run; not enough evidence to call the jump broken or working. The combined raw gate stays **HOLD**. Do not close gameplay, mobile hardware, graphics or external certification gates from this test.

## Reproduce
The existing `run-suite.py` drives the reusable safe browser audit. From its directory, with Python Playwright and a working Chromium:
```sh
npm ci
python run-suite.py /absolute/game.html --start '#play' --chromium /absolute/chromium
python lint-verdict-test.py
node lint-lifetime-init.test.cjs
python lint-native-verdict.py ../evidence/veil-r4/lifetime-native-r2.json
python lint-lifetime-native.py /absolute/owner-R4.html --lint node_modules/webgl-lint/webgl-lint.js --chromium /absolute/chromium --sha256 c71a182be33e11f1cf8ec4df5c72eb63485292c68dc30e430d2a44ad1485f7e4 --report native.json
python lint-native-verdict.py native.json
```
The native profile intentionally returns a nonzero status if a gameplay guard is unconfirmed; the JSON is retained. The separate classifier reports distinct instrumentation, gameplay and lint verdicts. Adapt control selectors and exact capture points per game, never substitute begin/ended timestamps or queue length for actual draw evidence. The generic browser gate returns FINDINGS for captured warnings, BLOCKED on incomplete instrumentation/required evidence, and only a scoped PASS for clean measured checks. Never infer a platform review, a hardware phone pass, persistence of integrations across machines, or the outcome of a Windows recorder.
