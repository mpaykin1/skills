# Violet v1.1 · 13 независимых промптов
Каждый исполнитель работает только в разрешённом staging. Никакой работы над A02/Башней/Бездной. Готовые артефакты передаются интегратору, статус DONE ставит только независимый gate.

## SOL-VIOLET-00 Источник, разрешения, заморозка
```text
Выполни только SOL-VIOLET-00 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-00",
  "title": "Источник, разрешения, заморозка",
  "status": "BLOCKED",
  "depends_on": [],
  "standards": [
    "AUDIT-SOURCE.md",
    "QUALITY-85.json"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-00/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "camera": "58° landscape; portrait resize 71°; renderer exposure 0.95",
    "frames": "0,1,2,3,4s video; 5 matching HTML frames after runtime available"
  },
  "algorithm": [
    "Повторно вычислить SHA256 HTML и MOV; несовпадение завершить BLOCKED.",
    "Воспроизвести decode base91+gzip стандартной библиотекой и сохранить payload manifest без копирования ограниченных ассетов.",
    "Извлечь 5 кадров видео и размеченные ROI ствола, арки, двух просветов, near/mid/far; не выдавать эталон за игру.",
    "При доступном WebGL зафиксировать 5 кадров HTML: cam matrix, target, fov, resolution, time, exposure, DPR, seed; высоты/метры установить через известный масштаб.",
    "Разобрать SOURCES.md, лицензии и происхождение HTML ассетов; отсутствие лицензии отмечать BLOCKED."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-00/baseline.json",
    "staging/SOL-VIOLET-00/source.SHA256SUMS",
    "staging/SOL-VIOLET-00/reference-roi.json",
    "staging/SOL-VIOLET-00/frames/"
  ],
  "tests": [
    "test -f baseline.json && sha256sum -c source.SHA256SUMS",
    "Пять парных кадров существуют и metadata каждой пары совпадает; иначе визуальные критерии BLOCKED",
    "Каждому внешнему ресурсу сопоставлен author/license/hash/redistribution; иначе export запрещён"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-00/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Cross-Skill Orchestrator",
    "META Living Engraving Engine",
    "META Clean Room Engine"
  ],
  "criteria": [
    "V-001",
    "V-002",
    "V-003",
    "V-004",
    "V-005",
    "V-006",
    "V-007",
    "V-008",
    "V-009",
    "V-010"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-01 Дома и механизмы несущего каркаса
```text
Выполни только SOL-VIOLET-01 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-01",
  "title": "Дома и механизмы несущего каркаса",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "ARCHITECTURE-STANDARDS.md",
    "QUALITY-85.json"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-01/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "families": 3,
    "wall_min_m": 0.12,
    "door_width_min_m": 0.8,
    "support_gap_max_m": 0.02
  },
  "algorithm": [
    "Импортировать только подтверждённые source geometry и seeds через runtime/building-forge.js; не менять данные HTML.",
    "Из извлечённых parts построить граф опор и отверстий; каждая балка получает socket и тип нагрузки.",
    "Собрать 3 плана с отдельными footprint/крышами; не масштабировать исходный меш целиком.",
    "Применить Organic Irregularity к краям с учётом прочности, затем единый collider и seam mask.",
    "Рендер шести сторон в HQ с одинаковым светом; устранить висящие балки, coplanar крыши, заложенные двери."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-01/buildings.mjs",
    "staging/SOL-VIOLET-01/building-sockets.json",
    "staging/SOL-VIOLET-01/house-turntables/"
  ],
  "tests": [
    "V-011–V-020: raycast опор ≤0.02 м, толщина ≥0.12 м",
    "V-016: sweep через дверь ≥0.80 м; 6-сторонний screenshot gate",
    "Ни одна соседняя пара одинаковых фасадов silhouette IoU>0.95"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-01/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Living Engraving Engine",
    "META Living Architecture",
    "META Organic Irregularity",
    "META Game Repair"
  ],
  "criteria": [
    "V-011",
    "V-012",
    "V-013",
    "V-014",
    "V-015",
    "V-016",
    "V-017",
    "V-018",
    "V-019",
    "V-020"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-02 Фонари, решётки и механизмы
```text
Выполни только SOL-VIOLET-02 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-02",
  "title": "Фонари, решётки и механизмы",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "ARCHITECTURE-STANDARDS.md",
    "LIGHTING-STANDARDS.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-02/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "metal_thickness_m": [
      0.002,
      0.008
    ],
    "pendulum_max_deg": 8,
    "emitter_unique_id": true
  },
  "algorithm": [
    "Из windowLayer и W20populateFixtures извлечь реальный источник, крепление, стекло и ось в отдельные slots.",
    "Создать варианты подвесной, настенный и уличный с едиными sockets; не менять protected fixture geometry.",
    "Передачи привязать к отношению зубьев, оси — к закреплённой базе, поворот ограничить зазором.",
    "Проверить fixture ON/OFF при фиксированной экспозиции и окружении; сохранить provenance каждого источника."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-02/fixtures.mjs",
    "staging/SOL-VIOLET-02/emitter-index.json",
    "staging/SOL-VIOLET-02/fixture-turntables/"
  ],
  "tests": [
    "Шесть видов и ручная проверка пересечения оси/стены",
    "Каждому emitter ID соответствует ровно один плафон/управление",
    "Полный механический цикл без самопроникновения"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-02/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Living Engraving Engine",
    "META Living Architecture",
    "Game Style Forge",
    "Texture Integrity Guard"
  ],
  "criteria": []
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-03 Риг механического героя
```text
Выполни только SOL-VIOLET-03 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-03",
  "title": "Риг механического героя",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "MODEL-ANIMATION-STANDARDS.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-03/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "max_weights_per_vertex": 4,
    "joint_weight_sum_epsilon": 0.001,
    "spark_socket_tolerance_m": 0.03
  },
  "algorithm": [
    "Проверить точный sha исходного body/texture/wires и source permissions; неподтверждённый донор не импортировать.",
    "Разложить защищённый меш на torso/limbs/wires не теряя topology; построить skeleton и inverse bind.",
    "Привязать искры к существующим socket anchors; отдельно сохранять исходную статическую модель HQ.",
    "Сверить нейтральную позу в 6 видах и deform bounds."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-03/hero-rig.glb",
    "staging/SOL-VIOLET-03/hero-bind.json",
    "staging/SOL-VIOLET-03/hero-turntables/"
  ],
  "tests": [
    "Все веса конечны, сумма 1±0.001",
    "В bind pose max vertex error ≤0.005 диагонали",
    "Смещение героя 1 м сохраняет искры у сокетов ≤0.03 м"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-03/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Living Engraving Engine",
    "meta-rig-motion",
    "Animation Quality",
    "META Frame Locomotion Guard"
  ],
  "criteria": [
    "V-027"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-04 Три титана: геометрия, панцирь и лицензии
```text
Выполни только SOL-VIOLET-04 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-04",
  "title": "Три титана: геометрия, панцирь и лицензии",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "MODEL-ANIMATION-STANDARDS.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-04/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "actors": [
      "mountain-17",
      "rootwood-83",
      "foundry-109"
    ],
    "bones_each": 20,
    "clips_each": 3
  },
  "algorithm": [
    "Из декодированного JSON извлечь hierarchy/clip manifests и отделить от внешних, требующих лицензии, мешей.",
    "Проверить источник и хэши каждого клипа/модели до допуска.",
    "Создать mesh/armor sockets без изменения исходной формы; твердотельные пластины получают вес одной кости.",
    "Сравнить bind pose и экстремальные позы в 6 видах."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-04/titans-manifest.json",
    "staging/SOL-VIOLET-04/armor-sockets.json",
    "staging/SOL-VIOLET-04/titan-turntables/"
  ],
  "tests": [
    "3 ID × 20 костей × 3 клипа × 22 трека подтверждены после decode",
    "Zero NaN и неотрицательные bounds, все части панциря видимы",
    "Каждая используемая лицензия/разрешение приложены в manifest"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-04/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Living Engraving Engine",
    "Animation Quality",
    "Texture Integrity Guard",
    "META Clean Room Engine"
  ],
  "criteria": [
    "V-021",
    "V-022",
    "V-023",
    "V-024",
    "V-025",
    "V-026",
    "V-028",
    "V-029",
    "V-030"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-05 Деревья, корни, лианы
```text
Выполни только SOL-VIOLET-05 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-05",
  "title": "Деревья, корни, лианы",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "TERRAIN-VEGETATION-STANDARDS.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-05/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "branch_orders_min": 3,
    "vine_attach_gap_max_m": 0.02,
    "wind_tip_m": [
      0.02,
      0.15
    ]
  },
  "algorithm": [
    "Использовать existing organic-tree.js/rebuildForest и frozen source geometry; source-derived seed, не копировать видео-контур.",
    "Построить 3D ветви taper + parent sockets, корни привязать к height sampler задачи 06 через интерфейс (без записи чужих файлов).",
    "Лианы крепить к ветви; провисание по gravity/catenary, anchor stationary; распределить высоты и толщины.",
    "Сопоставить маски арки/кроны с согласованными кадрами видео, сохранить отдельный HQ forest."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-05/forest.mjs",
    "staging/SOL-VIOLET-05/forest-sockets.json",
    "staging/SOL-VIOLET-05/forest-turntables/"
  ],
  "tests": [
    "Для каждой ветви parent socket и ненулевой радиус",
    "100% видимых лиан attach gap ≤0.02 м и wind anchor ≤0.01 м",
    "6 сторон, LOD silhouette IoU≥0.98; если кадр игры недоступен BLOCKED"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-05/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Living Engraving Engine",
    "META Organic Irregularity",
    "Living World Dual Animation",
    "Texture Integrity Guard"
  ],
  "criteria": [
    "V-040",
    "V-041",
    "V-042",
    "V-043",
    "V-044",
    "V-045",
    "V-046",
    "V-047",
    "V-048",
    "V-049"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-06 Неровный рельеф и проходимость
```text
Выполни только SOL-VIOLET-06 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-06",
  "title": "Неровный рельеф и проходимость",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "TERRAIN-VEGETATION-STANDARDS.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-06/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "seam_gap_max_m": 0.005,
    "ground_contact_max_m": 0.02,
    "path_slope_max_deg": 25
  },
  "algorithm": [
    "Собрать единственный height sampler из terrainSurface, подписать координатную систему XY→XZ и сетку.",
    "Генерировать эрозию/водосбор детерминированно без изменения protected road.",
    "От того же sampler строить рендер, collider и sockets леса; shared chunk edges + geomorph.",
    "Пройти героя и титанов по утверждённому маршруту, записать raycast, slope и contact traces."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-06/terrain.mjs",
    "staging/SOL-VIOLET-06/terrain-grid.json",
    "staging/SOL-VIOLET-06/seam-and-route.json"
  ],
  "tests": [
    "1000 проб на швах ≤0.005 м",
    "1000 сравнения collider/render ≤0.02 м",
    "Маршрут: уклон ≤25°, нет застревания/наслоения"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-06/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Living Engraving Engine",
    "META Organic Irregularity",
    "META Game Repair",
    "Atlas Lithium"
  ],
  "criteria": [
    "V-031",
    "V-032",
    "V-033",
    "V-034",
    "V-035",
    "V-036",
    "V-037",
    "V-038",
    "V-039"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-07 PBR и источники микродетали
```text
Выполни только SOL-VIOLET-07 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-07",
  "title": "PBR и источники микродетали",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00"
  ],
  "standards": [
    "MATERIALS-STANDARDS.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-07/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "orm": "R AO, G roughness, B metalness",
    "normal_seam_max_deg": 5,
    "color_seam_max_percent": 5
  },
  "algorithm": [
    "Инвентаризировать original material slots, sRGB/linear каналы и лицензию каждого texture payload.",
    "Построить correlated masks по curvature/moisture/exposure для камня, коры, железа, стекла, листьев и земли.",
    "Сохранить alpha/emission отдельно; перед атласом сделать макрокадры с нейтральным вращающимся светом.",
    "Исправлять только доказанные швы или неверные каналы; нельзя создавать чужие текстуры."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-07/materials.mjs",
    "staging/SOL-VIOLET-07/pbr-manifest.json",
    "staging/SOL-VIOLET-07/macro-renders/"
  ],
  "tests": [
    "100 texels/слот соответствуют назначенным ORM каналам",
    "6 white-light ракурсов, UV seams ≤5% color и ≤5° normal",
    "Влажное железо и мох не становятся металлическими"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-07/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Texture Integrity Guard",
    "META Organic Irregularity",
    "META Living Engraving Engine",
    "Atlas Lithium"
  ],
  "criteria": [
    "V-050",
    "V-051",
    "V-052",
    "V-053",
    "V-054",
    "V-055",
    "V-056",
    "V-057",
    "V-058",
    "V-059"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-08 Свет, окна и фиолетовая глубина
```text
Выполни только SOL-VIOLET-08 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-08",
  "title": "Свет, окна и фиолетовая глубина",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-00",
    "SOL-VIOLET-02",
    "SOL-VIOLET-07"
  ],
  "standards": [
    "LIGHTING-STANDARDS.md",
    "QUALITY-85.json"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-00/",
    "staging/SOL-VIOLET-02/",
    "staging/SOL-VIOLET-07/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-08/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "window_mask_resolution": 24,
    "flicker_delta_max_percent": 30,
    "fixed_exposure": 0.95
  },
  "algorithm": [
    "Сохранить W20 источник и 24×24 реальную aperture occlusion; собрать emitter IDs задачи 02.",
    "Зафиксировать exposure, камеру и время до теста; включить sky/window/fixture/fog по одному.",
    "Проверить проекции на стены/землю, hard blockers, reflection и shadow; туман по depth bins без замены силуэта.",
    "Сопоставить два светлых ROI видео только по matched camera, иначе BLOCKED."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-08/violet-lighting.mjs",
    "staging/SOL-VIOLET-08/light-onoff.json",
    "staging/SOL-VIOLET-08/lighting-frames/"
  ],
  "tests": [
    "0 ярких пикселей на глухой стене при одном включенном emitter",
    "OFF emitter гасит свой вклад, остальные остаются в пределах 1%",
    "При фиксированной экспозиции 120 кадров без скачка luminance >30%"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-08/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "Game Style Forge",
    "META Living Engraving Engine",
    "META Texture Integrity Guard",
    "Atlas Lithium"
  ],
  "criteria": [
    "V-060",
    "V-061",
    "V-062",
    "V-063",
    "V-064",
    "V-065",
    "V-066",
    "V-067",
    "V-068",
    "V-069"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-09 Реальные движения и контакты
```text
Выполни только SOL-VIOLET-09 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-09",
  "title": "Реальные движения и контакты",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-03",
    "SOL-VIOLET-04",
    "SOL-VIOLET-06"
  ],
  "standards": [
    "MODEL-ANIMATION-STANDARDS.md",
    "QUALITY-85.json"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-03/",
    "staging/SOL-VIOLET-04/",
    "staging/SOL-VIOLET-06/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-09/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "blend_seconds": [
      0.15,
      0.35
    ],
    "max_foot_slip_height_ratio": 0.02,
    "quat_norm": [
      0.999,
      1.001
    ]
  },
  "algorithm": [
    "Допускать только лицензированные source clips из задачи 04, сопоставить rest rotations и существующие WSetSourcePose/WContactY.",
    "Включить hero rig задачи 03; idle/walk/run/turn/stop лишь после доказательства каждого motion source; статичный герой — NEEDS_REWORK до этого.",
    "Порядок тика: root motion → collision sweep → foot IK on task06 sampler → additive sparks; синхронизировать pause/seek.",
    "Снять 120 кадров каждого клипа/перехода в 6 видах и сравнить native model-space transforms."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-09/motion.mjs",
    "staging/SOL-VIOLET-09/retarget-map.json",
    "staging/SOL-VIOLET-09/contact-traces.json"
  ],
  "tests": [
    "Все quaternions norm 0.999–1.001 и finite",
    "Foot sliding ≤0.02 роста, ноль телепортов >0.1 роста/кадр",
    "Повтор D.seek воспроизводит одинаковые joint matrices"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-09/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "Animation Quality",
    "META Frame Locomotion Guard",
    "META Game Repair",
    "meta-rig-motion"
  ],
  "criteria": [
    "V-070",
    "V-071",
    "V-072",
    "V-073",
    "V-074",
    "V-075",
    "V-076",
    "V-077"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-10 Интеграция HQ в существующий runtime
```text
Выполни только SOL-VIOLET-10 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-10",
  "title": "Интеграция HQ в существующий runtime",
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
  "standards": [
    "MASTER-ARCHITECTURE.md",
    "QUALITY-85.json"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-01/",
    "staging/SOL-VIOLET-02/",
    "staging/SOL-VIOLET-05/",
    "staging/SOL-VIOLET-06/",
    "staging/SOL-VIOLET-07/",
    "staging/SOL-VIOLET-08/",
    "staging/SOL-VIOLET-09/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-10/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "asset_contract": "assetId, sourceHash, license, sockets, collider, materialSlots, LOD, clips",
    "write_only": "staging/SOL-VIOLET-10"
  },
  "algorithm": [
    "Принять только REVIEW/DONE артефакты со SHA и прошедшими gates; локально скопировать их в собственный staging.",
    "Собрать модули существующим unified-world/build; сохранить исходную HQ игру под её SHA без правок.",
    "Снять fixed-camera кадры и шестисторонний осмотр, пройти маршрут, пересчитать любой изменённый collider.",
    "Зафиксировать native HQ для оптимизации."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-10/violet-hq.html",
    "staging/SOL-VIOLET-10/integration-manifest.json",
    "staging/SOL-VIOLET-10/hq-gates.json"
  ],
  "tests": [
    "Offline сборка без внешних зависимостей",
    "G0–G4: 6 сторон, ON/OFF, коллизии, полный цикл",
    "Входной SHA совпал, исходная игра не изменена"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-10/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Cross-Skill Orchestrator",
    "META Living Engraving Engine",
    "META Living Architecture",
    "META Game Repair"
  ],
  "criteria": []
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-11 Atlas Lithium без визуальной потери
```text
Выполни только SOL-VIOLET-11 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-11",
  "title": "Atlas Lithium без визуальной потери",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-10"
  ],
  "standards": [
    "ATLAS-LITHIUM-STANDARDS.md",
    "QUALITY-85.json"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-10/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-11/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "target_html_bytes": 1000000,
    "silhouette_iou_min": 0.98,
    "normal_error_p95_max_deg": 5
  },
  "algorithm": [
    "Заморозить HQ и получить byte ledger декодера, геометрии, материалов, motion и overhead по фактическому HTML.",
    "Сжать по одному крупнейшему вкладчику: shared geometry, quantization, ORM, декодер; сохранить HQ и каждый прошедший compact.",
    "После каждого изменения сравнить геометрию, 6 native-resolution кадров, клипы и light ON/OFF с теми же фазами.",
    "При неуспехе откатить только кандидата, выбрать лучший прошедший и записать остаток до 1 MB."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-11/violet-compact.html",
    "staging/SOL-VIOLET-11/byte-ledger.json",
    "staging/SOL-VIOLET-11/native-parity.json"
  ],
  "tests": [
    "Размер compact измерен по HTML, а не ZIP",
    "Silhouette IoU≥0.98, geometry max error ≤0.005 диагонали",
    "9 клипов сохранены, frame phases and contact tests проходят"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-11/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "Atlas Lithium",
    "Model Compression",
    "META Texture Integrity Guard",
    "Animation Quality"
  ],
  "criteria": [
    "V-078",
    "V-080",
    "V-081",
    "V-082",
    "V-083",
    "V-084",
    "V-085"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```

## SOL-VIOLET-12 Независимая приёмка и публикация кандидата
```text
Выполни только SOL-VIOLET-12 для Violet. Проверь SHA исходников и зависимости.
{
  "id": "SOL-VIOLET-12",
  "title": "Независимая приёмка и публикация кандидата",
  "status": "FREE",
  "depends_on": [
    "SOL-VIOLET-11"
  ],
  "standards": [
    "QUALITY-85.json",
    "QUALITY-GATES.md"
  ],
  "source_ref": {
    "github_assignment": "mpaykin1/skills@fa9db65d048ac33f35dd268ed0b617659a38e4dd",
    "html_filename": "Violet5-Atlas-Slim(2).html",
    "html_sha256": "923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b",
    "video_filename": "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "video_sha256": "5680d5c61bbe177907c19187e405de4ea7812bd9fb3bfdcef197e701164bd063"
  },
  "inputs": [
    "Violet5-Atlas-Slim(2).html",
    "4A8CD28D-E2AA-4684-BC14-44B832F15CBA.mov",
    "QUALITY-85.json",
    "staging/SOL-VIOLET-11/"
  ],
  "read_only_sources": [
    "decoded/payload-5.bin from exact input using AUDIT-REPRODUCE.py",
    "META Living Engraving Engine runtime/building-forge.js and runtime/organic-tree.js only after verified ref"
  ],
  "allowed_paths": [
    "staging/SOL-VIOLET-12/**"
  ],
  "protected_paths": [
    "main",
    "meta6",
    "A02",
    "Башня",
    "Бездна",
    "original HQ and compact",
    "all other staging/SOL-VIOLET-*"
  ],
  "parameters": {
    "orientations": [
      "990x512",
      "414x896"
    ],
    "runtime_s": 60,
    "physical_iphone_required_for_claim": true
  },
  "algorithm": [
    "Сверить SHA и source permissions; 85 критериев пересчитать по записям фактического запуска, неизвестное оставить BLOCKED.",
    "Проверить 6 ракурсов, 5 matched кадров, источник ON/OFF, движение и коллизии HQ/compact при одном seed.",
    "Измерить cold start, memory, p95 frame, сетевые запросы, обе ориентации; physical iPhone только при реальном доступе.",
    "Сохранить итоговый PASS/NEEDS_REWORK/BLOCKED по каждому критерию и откатить сборку при любом обязательном FAIL."
  ],
  "deliverables": [
    "staging/SOL-VIOLET-12/acceptance.json",
    "staging/SOL-VIOLET-12/artifact-sha256.txt",
    "staging/SOL-VIOLET-12/final-review.md"
  ],
  "tests": [
    "Ровно 85 критериев с ссылкой на файл/кадр/лог",
    "SHA256SUMS проверен и readback GitHub/plugins выполнен",
    "Ни один BLOCKED не превращён в PASS без артефакта"
  ],
  "on_failure": "Сохранить FAIL log и минимальный seed в staging/SOL-VIOLET-12/; восстановить последнюю проверенную версию только своих файлов; выставить BLOCKED, не писать в зависимости и защищённые пути.",
  "skills": [
    "META Cross-Skill Orchestrator",
    "META Game Repair",
    "Atlas Lithium",
    "Game Style Forge"
  ],
  "criteria": [
    "V-079"
  ]
}
Не объявляй PASS без файла фактического измерения; при неуспехе выполни on_failure.
```
