## SOL-VIOLET-00 — Заморозка
```text
{
  "id": "SOL-VIOLET-00",
  "title": "Заморозка",
  "status": "BLOCKED",
  "depends_on": [],
  "standard": "VIOLET-REFERENCE-ANALYSIS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "VIOLET-REFERENCE-ANALYSIS.md"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-00/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Снять кадры и инвентаризацию, сверить SHA и лицензии",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "manifest.json",
    "camera.json",
    "frames"
  ],
  "tests": [
    "SHA совпадает; реальный кадр и координаты"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-01 — Здания
```text
{
  "id": "SOL-VIOLET-01",
  "title": "Здания",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "ARCHITECTURE-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "ARCHITECTURE-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-01/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Извлечь граф несущих элементов, проёмы, крыши и варианты",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "buildings.js",
    "sockets.json"
  ],
  "tests": [
    "6 сторон, проходимые двери, опоры"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-02 — Фонари и механизмы
```text
{
  "id": "SOL-VIOLET-02",
  "title": "Фонари и механизмы",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "ARCHITECTURE-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "ARCHITECTURE-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-02/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Разделить корпус, стекло, оси, эмиттеры; собрать варианты",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "fixtures.js",
    "emitters.json"
  ],
  "tests": [
    "полный оборот, ON/OFF, зазоры"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-03 — Герой
```text
{
  "id": "SOL-VIOLET-03",
  "title": "Герой",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "MODEL-ANIMATION-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "MODEL-ANIMATION-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-03/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Сохранить меш, создать риг и привязки",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "hero.glb",
    "rig.json"
  ],
  "tests": [
    "bind pose, веса, сокеты"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-04 — Титаны
```text
{
  "id": "SOL-VIOLET-04",
  "title": "Титаны",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "MODEL-ANIMATION-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "MODEL-ANIMATION-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-04/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Извлечь три рига и клипы, проверить лицензии",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "titans.glb",
    "clips.json"
  ],
  "tests": [
    "20 костей на источник, 9 клипов, контакты"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-05 — Лес
```text
{
  "id": "SOL-VIOLET-05",
  "title": "Лес",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "TERRAIN-VEGETATION-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "TERRAIN-VEGETATION-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-05/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Ветвление, корни, лианы, ветер",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "forest.js",
    "rootSockets.json"
  ],
  "tests": [
    "крепления, силуэт, фазы"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-06 — Рельеф
```text
{
  "id": "SOL-VIOLET-06",
  "title": "Рельеф",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "TERRAIN-VEGETATION-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "TERRAIN-VEGETATION-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-06/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Единый sampler, эрозия, путь, коллайдер",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "terrain.js",
    "height.json"
  ],
  "tests": [
    "raycast, швы, маршрут"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-07 — Материалы
```text
{
  "id": "SOL-VIOLET-07",
  "title": "Материалы",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standard": "MATERIALS-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "MATERIALS-STANDARDS.md",
    "staging/SOL-VIOLET-00/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-07/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Создать PBR библиотеку и причинные маски",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "materials.js",
    "pbr.json"
  ],
  "tests": [
    "macro, rotating light, каналы"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-08 — Свет
```text
{
  "id": "SOL-VIOLET-08",
  "title": "Свет",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00",
    "SOL-VIOLET-02",
    "SOL-VIOLET-07"
  ],
  "standard": "LIGHTING-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "LIGHTING-STANDARDS.md",
    "staging/SOL-VIOLET-00/",
    "staging/SOL-VIOLET-02/",
    "staging/SOL-VIOLET-07/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-08/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Настроить эмиттеры, маски, туман",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "lighting.js",
    "phases.json"
  ],
  "tests": [
    "ON/OFF, тени, утечки"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-09 — Анимации
```text
{
  "id": "SOL-VIOLET-09",
  "title": "Анимации",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-03",
    "SOL-VIOLET-04",
    "SOL-VIOLET-06"
  ],
  "standard": "MODEL-ANIMATION-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "MODEL-ANIMATION-STANDARDS.md",
    "staging/SOL-VIOLET-03/",
    "staging/SOL-VIOLET-04/",
    "staging/SOL-VIOLET-06/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-09/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Ретаргет, root motion, IK, переходы",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "motion.js",
    "contacts.json"
  ],
  "tests": [
    "полные циклы, контакты, коллизии"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-10 — HQ интеграция
```text
{
  "id": "SOL-VIOLET-10",
  "title": "HQ интеграция",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-01",
    "SOL-VIOLET-02",
    "SOL-VIOLET-05",
    "SOL-VIOLET-06",
    "SOL-VIOLET-07",
    "SOL-VIOLET-08",
    "SOL-VIOLET-09"
  ],
  "standard": "MASTER-ARCHITECTURE.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "MASTER-ARCHITECTURE.md",
    "staging/SOL-VIOLET-01/",
    "staging/SOL-VIOLET-02/",
    "staging/SOL-VIOLET-05/",
    "staging/SOL-VIOLET-06/",
    "staging/SOL-VIOLET-07/",
    "staging/SOL-VIOLET-08/",
    "staging/SOL-VIOLET-09/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-10/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Собрать модули в существующем runtime",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "violet-hq.html"
  ],
  "tests": [
    "offline, маршрут, G0–G4"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-11 — Atlas
```text
{
  "id": "SOL-VIOLET-11",
  "title": "Atlas",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-10"
  ],
  "standard": "ATLAS-LITHIUM-STANDARDS.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "ATLAS-LITHIUM-STANDARDS.md",
    "staging/SOL-VIOLET-10/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-11/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Измерить ledger, сжать поэтапно с откатом",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "violet-compact.html",
    "ledger.json"
  ],
  "tests": [
    "G5, размер, паритет"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```

## SOL-VIOLET-12 — Финальная приёмка
```text
{
  "id": "SOL-VIOLET-12",
  "title": "Финальная приёмка",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-11"
  ],
  "standard": "QUALITY-GATES.md",
  "source_ref": "fa9db65d048ac33f35dd268ed0b617659a38e4dd",
  "inputs": [
    "Violet5-Atlas-Slim(2).html SHA256 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "QUALITY-GATES.md",
    "staging/SOL-VIOLET-11/"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-12/**"
  ],
  "protected": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ/compact",
    "other task paths"
  ],
  "algorithm": [
    "Проверить входные SHA и зависимости",
    "Проверить все gates, readback и устройства",
    "Выполнить проверки и сохранить артефакты"
  ],
  "deliverables": [
    "acceptance.json"
  ],
  "tests": [
    "G0–G7, обе ориентации"
  ],
  "on_failure": "Откатить собственный staging до последней прошедшей версии; BLOCKED с причиной; не менять чужие файлы."
}
Исполни только эту задачу. FREE не означает готовность при незавершённых зависимостях. REVIEW после выполнения, DONE только после независимой приёмки.
```
