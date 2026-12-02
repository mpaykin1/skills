# CINEMATIC 2.5D WORLDS

Текущий кандидат v0.3.0 объединяет исходный проект с четырьмя PNG-кандидатами из ветки окружения. Готовые файлы — [cinematic.html](../../cinematic.html) и [demo.html](demo.html). Стрелки, A/D, перетаскивание или экранные пиктограммы двигают боковую камеру. Верхние пиктограммы переключают проекцию и качество. При отсутствии WebGL2 открывается встроенный Canvas-просмотр окружения.

Из корня пакета выполните `npm ci --ignore-scripts`, `npm test`, `npm run build` под Node.js 22+. Если стандартный кэш npm недоступен, задайте `npm_config_cache=/tmp/cinematic-npm`. HTML содержит движок, текстуры, сцены и лицензионные уведомления. Для повторной сборки отдельного Canvas-просмотра используйте `python3 skills/cinematic-2d-worlds/environment/build.py`.

- [Контрольная точка v0.3.0](../../checkpoints/20261202-runtime-03/checkpoint.json).
- [Предыдущая контрольная точка окружения](checkpoint.json).
- [Текущий статус и продолжение](PROGRESS.json).
- [Исходные версии и статус опенсорсов](opensource.json).
