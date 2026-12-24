# Бот WebKit (движок iPhone) для «Гигантов»

Нужно: `apt install webkit2gtk-driver xvfb` (Linux), Node 22.
1. `python3 -I expose.py игра.html x.html` — крючки камеры и `window.__GM`, `__TXL`.
2. `python3 -I prep.py x.html p.html` — заняты глобальные `t,P,g,W,H…` (баг синего экрана iPhone), счёт ошибок, FPS, отрисовок и треугольников.
3. `python3 soak.py 40 > s.json`, затем `node wk.mjs /полный/путь/p.html вывод 390 844 "$(cat s.json)"` — бот 40 с ходит, бьёт, прыгает, открывает меню, фильм, свободный взгляд; печатает ошибки, FPS, отрисовки.
4. `python3 bench1.py > b.json` — неподвижный вид без монстров, три замера FPS: сравнивать старую и новую сборку на одном `?seed=`.
Нужно 0 ошибок и FPS не ниже старой сборки. На настоящем телефоне FPS бот не меряет.
