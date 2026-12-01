# Real ASCII Converter 0.1.1

Continued from commit `4e8077a728435f95a7aa6e4980e54022592ed35e`. The existing CPU reference is preserved in the repository at `demo.html`. The packaged game candidate uses that filename and preserves the CPU scene as `cpu-reference.html`.

The copy of «Остров сумерек» uses its existing Three.js r160 engine. Use the ASCII button or X in the standalone game. The original game remains at `meta-assets/projects/experiment07/stage18/source-original.html`. The exact HTML source is pinned by SHA-256 in the build script.

```sh
npm ci --ignore-scripts
node build-isle.mjs /path/to/source-original.html /path/to/new/demo.html
node build-isle.mjs /path/to/source-original.html /path/to/new/baseline.html baseline
```

Use `three-ascii.mjs` for other Three.js WebGL2 scenes. See `isle-ascii.mjs` for explicit shader anchors and `diagnostics/README.md` for offline model and codec tools. Open `PROGRESS.json` for the verified checkpoint and `META_FINISH.json` for remaining acceptance work.
