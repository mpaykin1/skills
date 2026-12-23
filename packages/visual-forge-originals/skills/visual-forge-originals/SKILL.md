---
name: visual-forge-originals
description: Архив оригинальных сцен Winter Noir и Afterlight для скилла visual-forge. Достаёт исходную сцену, функцию или модель байт в байт. Для просьб “возьми оригинал”, “покажи исходник”.
---

# Оригиналы Winter Noir и Afterlight

Хранилище первоисточников: `assets/originals.tar.xz`. Для работы в играх бери `visual-forge`; сюда иди, когда нужен сам оригинал — сверить вид, взять редкую деталь, продолжить старую сцену.

```bash
python3 scripts/originals.py list                              # все сцены
python3 scripts/originals.py find makeGarden                   # где имя, модель, функция
python3 scripts/originals.py scene ИМЯ.html --out сцена.html   # сцена целиком
python3 scripts/originals.py noir|after|arch ...               # родные инструменты архивов (без ключей — подсказка)
python3 scripts/originals.py encounter --scene lightning --weapon coil --out файл.html
```

Первый запуск распаковывает около 140 МБ во временную папку. Нужен Python 3.12 или новее. Имена с пробелами бери в кавычки.

Внутри лежат и собственные SKILL.md обоих исходных скиллов: `skills/winter-noir`, `skills/meta-afterlight-horror-fx`. Их правила про утверждённые щупальца и мягкую оптику действуют.

Чего нет: пяти из шести файлов Blender (ради размера). Оставлен последний, `Winter-Noir-Wind-World-v5-Blender51.blend`; остальные — в исходном ZIP автора. Three.js — лицензия MIT.
