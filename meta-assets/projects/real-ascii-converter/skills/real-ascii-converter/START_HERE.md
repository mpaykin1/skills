# Real ASCII Converter 0.7.5 — source candidate

Read `PROGRESS.json` and `checkpoints/20261203-color-character-v075/checkpoint.json`. The live game and `demo.html` retain the last verified version until the visual/color, character, map and gameplay gates pass. Original source: `meta-assets/projects/experiment07/stage18/source-original.html` (SHA-256 pinned in build-isle.mjs). Work only on `lab/real-ascii-converter-v010`; never main or meta6.

```sh
npm ci --ignore-scripts
node build-isle.mjs ../../../experiment07/stage18/source-original.html /tmp/isle-dual.html
node build-isle.mjs ../../../experiment07/stage18/source-original.html /tmp/isle-ascii.html --ascii-only
node diagnostics/check-ascii-look.cjs demo.html /tmp/ascii-before --expect-fail
node diagnostics/check-ascii-look.cjs /tmp/isle-dual.html /tmp/ascii-after
node diagnostics/check-isle.cjs /tmp/isle-dual.html
node diagnostics/check-map-icons.cjs /tmp/isle-dual.html /tmp/ascii-map
```

Keep dual mode and ASCII-only separate. Inspect actual paired hero/enemy, water and stone screenshots. No publication until the browser gates, full primitive checks, FPS and actual device validation are satisfied. Existing publication: https://mpaykin1.github.io/skills/real-ascii-converter/ .
