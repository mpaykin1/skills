# Открытый код и данные

## Внутри скилла
| Что | Лицензия | Где | КБ |
|---|---|---|---|
| webgl-noise (Ashima Arts, Stefan Gustavson), https://github.com/stegu/webgl-noise | MIT | simplex 3D + fbm в `engine/gl.js` (облака, трещины, пыль, воронка) | ≈1,6 |
| Движения героя: Mesh2Motion / Quaternius (16 клипов, ретаргет на скелет 22 кости) | CC0 | `assets/data/anim.json` (сжато deflate) | 85,6 |
| Сетка героя и плащ — из «Winter Noir: Giants» (игра владельца, скилл `chasm-forge`) | своя | `assets/data/hero.json` | 64,8 |
| Скелет, ткань плаща, обёртка без чёрного экрана — из артефакта владельца «Saltlamp Row» | своя | `engine/hero3d.js` | — |
| @sparticuz/chromium (только боты, не в игре) | MIT | `scripts/browser.mjs` | 0 в игре |

## Сознательно не взяты
| Библиотека | Зачем могла бы | Чем заменено |
|---|---|---|
| three.js (MIT, ~600 КБ) | скелет, glTF, материалы | своя программа FINE на 15 КБ: кости в текстуре, одна программа на все модели |
| OutlineEffect / MeshToonMaterial (three.js) | контур и мультяшный свет | обратная оболочка с толщиной в пикселях + жёсткая граница света |
| closed-chain-ik-js (MIT) | ноги и руки | двухзвенный IK в плоскости бедро–стопа, `armAim` |
| Rapier (Apache-2.0) | физика глыб | парабола, орбиты с `damp`, свои попадания |

Нужна чужая модель в glTF со скелетом — подключать three.js точной версии с cdnjs и добавлять в `tools/oss_licenses.json` (`python3 tools/oss_check.py --update`).
