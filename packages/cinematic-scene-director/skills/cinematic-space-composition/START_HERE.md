# Cinematic Space — восстановление проекта

Смотри [PROGRESS.json](PROGRESS.json) для точных артефактов и следующего атома. Оригинальные эскизы, исходное видео и 16 восстановленных ТЗ остаются в авторском каталоге HYBRID 3D ASCII, а не в git-снимке. Не заменяй оригиналы и не создавай второй каталог.

1. Открой [S10](examples/CinematicSpace_S10_small_fast_ship.html) без сети, общий вид 8. Новый аппарат виден в общем мире; вид 10 после грузового корабля показывает его отдельно.
2. Для восстановления исходной сборки запусти `python3 scripts/build-fast-ship.py /tmp/cinematic-space-S10-raw.html`, затем `python3 scripts/apply-camera-cache.py /tmp/cinematic-space-S10-raw.html /tmp/cinematic-space-S10.html`. Исходный контроль: [S09](examples/CinematicSpace_S09_cargo_convoy.html).
3. Следующий объект — S10, броневой грузовой модуль. Он не входит в сборку S10 с малым кораблём S09. Принятые объекты неизменны; новый модуль проверить в общей композиции и отдельно.

## Актуальная сборка S11

- Открой [Cinematic Space S11](examples/CinematicSpace_S11_Orbital_Flyby.html) без сети. Первый вид — общий пролёт, затем идут новые индивидуальные просмотры. Базовый общий вид по-прежнему доступен (8).
- Воспроизведение: `python3 source/s11/build-all.py examples/CinematicSpace_S10_small_fast_ship.html /tmp/CinematicSpace_S11.html` из папки профиля.
- Объекты S01–S16 подключены в общий пролёт. Следующий шаг — художественная приёмка владельцем и замер на физическом телефоне. Игровые цели и мировые коллайдеры вне этого этапа.
