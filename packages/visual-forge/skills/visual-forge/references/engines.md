# Не Three.js: спрайты, GIF, GLB

`python3 scripts/bake.py ЧТО --as sprite|gif|glb|png --out папка`. Полный список — `bake.py list`, все ключи — `bake.py -h`. Нужны Node, `playwright` с Chromium, `Pillow`, `numpy`.

```bash
bake.py hero:brisk --view side --frames 16            # бег сбоку: лист + JSON
bake.py hero:measured --dirs 8 --view iso --size 128  # 8 направлений: строка = направление
bake.py gear-gate --as gif --event open=1 --pingpong  # прозрачный GIF, чтобы показать в чате
bake.py shot:frost --view front --frames 8            # выстрел
bake.py music-box --as glb --seconds 3                # 3D для Godot, Unity, Blender
bake.py sedan-old --as png --size 512 --set rust=.8,snow=.3 --mood moon
```

JSON: `frame` сторона кадра, `columns`, `rows`, `frames`, `directions`, `fps`, `pivot` — точка опоры 0–1, `metersPerFrame` — сколько метров в кадре (так все спрайты ставятся в одном масштабе).

- **Canvas 2D:** `x.drawImage(img,(i%columns)*frame,(i/columns|0)*frame,frame,frame,px-pivot[0]*s,py-pivot[1]*s,s,s)`, `i=Math.floor(t*fps)%frames`. Выстрелы рисуй с `globalCompositeOperation='lighter'`.
- **Phaser:** `load.spritesheet(key,png,{frameWidth:frame,frameHeight:frame})`, `setOrigin(...pivot)`.
- **Godot 4:** GLB перетащи в проект, включи в материале Vertex Color → Use as Albedo; спрайт — `Sprite2D` с `hframes=columns`, `vframes=rows`.
- **Unity:** GLB через glTFast; спрайт — Sprite Mode Multiple, сетка по `frame`.
- **Roblox:** GLB через 3D Importer; цвет вершин Studio может не показать — проверь и при нужде задай материалы там. Анимацию частей повтори скриптом на Motor6D.

GLB хранит цвет в вершинах и движение частей, но не туман, мокрый блеск и плёнку: их даёт движок. Герой, монстры, щупальца и выстрелы живут на шейдере — их бери спрайтами. Для пиксельной игры пеки `--size 64` и увеличивай без сглаживания.
