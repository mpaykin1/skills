# Real ASCII Converter 0.7.0 — source candidate

Read `PROGRESS.json` and `checkpoints/20261202-replace-v070/checkpoint.json`. The live game and `demo.html` are intentionally the last verified version until this candidate passes the visual gate. Original source: `meta-assets/projects/experiment07/stage18/source-original.html` (SHA-256 pinned in build-isle.mjs). Work only on `lab/real-ascii-converter-v010`; never main or meta6.

```sh
npm ci --ignore-scripts
node build-isle.mjs ../../../experiment07/stage18/source-original.html /tmp/isle-dual.html
node build-isle.mjs ../../../experiment07/stage18/source-original.html /tmp/isle-ascii.html --ascii-only
node diagnostics/check-ascii-look.cjs demo.html /tmp/ascii-before --expect-fail
node diagnostics/check-ascii-look.cjs /tmp/isle-dual.html /tmp/ascii-after
node diagnostics/check-isle.cjs /tmp/isle-dual.html
```

Keep dual mode and ASCII-only separate. Compare bytes and screenshots; inspect unsupported shader inventory; run parity and real mobile checks before replacing demo/Pages. Existing publication: https://mpaykin1.github.io/skills/real-ascii-converter/ . Previous progress is recoverable from plugin release `pluginrel_6b101320a8e8819191dec060ea6540d2` and the branch history. See prior checkpoints.
