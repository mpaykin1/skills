# Real ASCII Converter 0.6.3

This Three.js candidate merges the supplied v0.6 checkpoint with the published [0.1.1 game conversion](https://github.com/mpaykin1/skills/commit/742b95d05cf7c1ce3885015dff4a230e2ce69573). The original «Остров сумерек» source remains at `meta-assets/projects/experiment07/stage18/source-original.html`. Open `demo.html` over local HTTP. Use ASCII or X to switch to the original graphics. Use Ч/Б or G to switch between monochrome and color ASCII. The supplied checkpoint is preserved in `checkpoints/real-ascii-v06.zip`. The earlier CPU reference remains in `cpu-reference.html`.

```sh
npm ci --ignore-scripts
node build-isle.mjs ../../../experiment07/stage18/source-original.html /path/to/new/demo.html
node diagnostics/check-isle.cjs /path/to/new/demo.html
```

The build pins the source SHA-256, bundles the original Three.js r160 and embeds its assets. Use `three-ascii.mjs` for the material adapter or `converter.mjs` for the v0.6 API. `postprocess.mjs` offers an optional final color pass for an existing composer. `diagnostics/README.md` covers offline model and codec tools. [PROGRESS.json](PROGRESS.json), the [merge checkpoint](checkpoints/20261202-merge-v062/checkpoint.json), and [META_FINISH.json](META_FINISH.json) record verification and open work.

## Публикация и продолжение

[Играть в сборку 0.6.2](https://mpaykin1.github.io/skills/real-ascii-converter/) · [Скачать Остров.zip](https://mpaykin1.github.io/skills/real-ascii-converter/%D0%9E%D1%81%D1%82%D1%80%D0%BE%D0%B2.zip)

В архиве автономный `Остров.html`. Обе ссылки проверены по SHA-256 сборки из `924efc6bbc1187c3dca5ccbf9b838dacfd39e4c4`. `candidate.html` сохраняет следующий этап материалов. Перед продвижением кандидата сверьте браузерные проверки и проверьте игру на физическом iPhone.
