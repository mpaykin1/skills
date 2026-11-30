# ГИФ СНАРУЖИ
Вызов: «ГИФ СНАРУЖИ: заброшенный вокзал, ночная масляная живопись» или приложите референс. Скил использует доступный генератор изображений и локальную сборку Pillow. Не содержит отдельной модели генерации.

Скрипт `skills/gif-outside/scripts/gif_pack.py`:
- `python gif_pack.py build frames/ asset.gif --ms 160` — кадры PNG в лексикографическом порядке, 6–10, общий размер.
- `python gif_pack.py tile asset.gif preview.gif --axes xy` — превью шва (x или xy).
- `python gif_pack.py pack assets/ spec.json project.zip` — проверка и ZIP, галерея и метаданные.

spec.json — объект с массивом assets. Каждый элемент: {"name":"fasad_okna","transparent":true,"seam":"none"}. seam: none, x, xy. Опционально min_width, min_height, square. Для неба укажите 1280,640; для земли square:true. Скрипт проверяет базовые технические условия, художественная проверка обязательна отдельно. Зависимости: Python 3 и Pillow.
