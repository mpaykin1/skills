# Real ASCII Converter 0.6.1

Resumed from the owner-supplied archive `checkpoints/real-ascii-v06.zip` and integrated into the tested Three.js game copy at commit `8089b9b4ea9b13f8c735387172d9ab149bf37533`. The verified playable 3D ASCII candidate is available as `demo.html` in this branch and in the package. The existing CPU reference is preserved as `cpu-reference.html`.

The copy of «Остров сумерек» uses its existing Three.js r160 engine. Use the ASCII button or X to toggle the original graphics. Use Ч/Б or G to toggle monochrome ASCII when ASCII is active. The original game remains at `meta-assets/projects/experiment07/stage18/source-original.html`. The exact HTML source is pinned by SHA-256 in the build script.

```sh
npm ci --ignore-scripts
node build-isle.mjs /path/to/source-original.html /path/to/new/demo.html
node build-isle.mjs /path/to/source-original.html /path/to/new/baseline.html baseline
```

Use `three-ascii.mjs` for other Three.js WebGL2 scenes. See `isle-ascii.mjs` for explicit shader anchors and `diagnostics/README.md` for offline model and codec tools. Open `PROGRESS.json` for the verified checkpoint and `META_FINISH.json` for remaining acceptance work.
