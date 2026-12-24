# Открытый код

## Внутри скилла
| Библиотека | Лицензия | Что взято | КБ |
|---|---|---|---|
| webgl-noise (Ashima Arts, Stefan Gustavson), https://github.com/stegu/webgl-noise | MIT | simplex 3D + fbm в `engine/gl.js` (облака, трещины, пыль, воронка) | ≈1,6 |
| @sparticuz/chromium 138 (только для ботов, не в игре) | MIT | Chromium с WebGL2 из npm, когда Playwright не может скачать браузеры | 0 в игре |

Текст лицензии webgl-noise — `LICENSE-webgl-noise.txt`.

## Сознательно не взяты (свой код меньше и быстрее на телефоне)
| Библиотека | Зачем могла бы понадобиться | Чем заменено |
|---|---|---|
| three.js (MIT, ~600 КБ) | сцена и материалы | свой WebGL2 на 22 КБ: 3 программы, 1 проход сцены |
| MeshToonMaterial + OutlineEffect (three.js) | мультяшный свет и контур | 3 тона света в шейдере; контур — края по глубине/нормали знаками ASCII, у бойцов — тушь в Canvas 2D |
| pmndrs/postprocessing (zlib) | зерно, аберрация, виньетка | 6 строк в ASCII-проходе |
| closed-chain-ik-js (MIT) | щупальца и ноги | `ik2` (2 звена) + цепочки Верле |
| three.quarks (MIT) | частицы песка | инстансы пыли и `uPuff[12]` в вершинном шейдере |
| Rapier (Apache-2.0, 1,5 МБ) | физика глыб | парабола + стоп-кадр, своя проверка попаданий |

Если игре этого вида нужна настоящая 3D-модель героя (glTF со скелетом) — подключать three.js точной версии с cdnjs (`three@0.160.0` или новее, не `latest`) и добавлять в `tools/oss_licenses.json` через `python3 tools/oss_check.py --update`.
