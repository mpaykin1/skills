# s5-voxel-game-creator-skills-voxel-game-creator

PR: https://github.com/mpaykin1/skills/pull/161 (draft)

- [x] Шаг 1: оригинал идентифицирован в релизе voxel-game-creator 0.19.8, pluginrel_6b10dd7cf3c4819184986d548d5240bd; `skills/voxel-game-creator/examples/blockbench-assets/voxel-lantern.glb`, 3404 байта. Извлекатель подготовлен: https://github.com/mpaykin1/skills/commit/b6661765dbe1ffd04eadab210cdafcd0f7346708.
- [x] Шаг 2: восстановлен отсутствовавший NEXT.md для чернового PR; повторная проверка источника подтвердила текущий релиз 0.19.8. GitHub code search по `voxel-lantern.glb` в mpaykin1 и поиск архива по имени в Library не дали результатов. API архива выдал ссылку, но загрузчик её не принял, DNS хоста в контейнере не разрешается. SHA оригинала пока неизвестен. Ссылка на коммит этого шага: история NEXT.md в данной ветке.
- [ ] Шаг 3 (СЛЕДУЮЩИЙ): получить байты оригинала из архива указанного релиза через среду с доступом к архиву; не публиковать временную подписанную ссылку. Запустить `python3 packages/voxel-game-creator/skills/voxel-game-creator/examples/recover_voxel_lantern.py /path/to/release.tar.gz`. Проверить размер 3404 и GLB 2.0; закоммитить оригинальные `.glb.b64` + `.glb.sha256` по П1а вместе с обновлением NEXT.md.
- [ ] Шаг 4: проверить Unpack base64 binaries и Skill package check S1–S9, сверить SHA-256 восстановленного GLB; записать ссылки на прогоны. Удалить NEXT.md и перевести PR в ready только после подтверждения S5. Не сливать самостоятельно.

Модель не восстановлена; заменять её или удалять ссылку запрещено. Main не изменять.
