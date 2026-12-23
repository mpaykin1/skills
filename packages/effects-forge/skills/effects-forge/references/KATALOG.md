# Соответствие: 172 идеи из Car Effects → рецепты

Имя рецепта — готово, `fx.play` / `fx.start`. «Механика» — это поведение предмета (яма, упавшее дерево, крен кузова), а не частицы: её делает код игры, рецепт ставится на её события. Исходный код 52 оригиналов Mayhem City: `python3 scripts/original.py <ID>`.

| ID | Название | Рецепт |
|---|---|---|
| shots-01 | Одиночные пули | `tracer` |
| shots-02 | Дробь | `cluster` |
| shots-03 | Ракеты | `spiral` |
| shots-04 | Вращающиеся гранаты | `smallBlast` |
| shots-05 | Струя огнемёта | `flamethrower` |
| shots-06 | Коктейль Молотова | `incendiary` |
| shots-07 | Вспышки выстрелов | `muzzle` |
| shots-08 | Гильзы | `hotShell` |
| shots-09 | Дымовые шлейфы ракет | `spiral` |
| shots-10 | Огненные шлейфы ракет | `spiral` |
| shots-11 | Искры попадания | `ricochet` |
| shots-12 | Рикошеты | `ricochet` |
| explosions-01 | Световая вспышка | `explosion` |
| explosions-02 | Ударная волна | `shockwave` |
| explosions-03 | Огненное облако | `explosion` |
| explosions-04 | Клубы дыма | `ashCloud` |
| explosions-05 | Искры | `explosion` |
| explosions-06 | Обломки | `explosion` |
| explosions-07 | Осколки стекла | `glassBurst` |
| explosions-08 | Детали кузова | `armorChunks` |
| explosions-09 | Пылевое облако | `dustWave` |
| explosions-10 | Следы гари | `soot` |
| explosions-11 | Отбрасывание автомобилей | механика |
| explosions-12 | Возгорание объектов | `groundFire` |
| explosions-13 | Дрожание камеры | `fx.shake` |
| explosions-14 | Замедление времени | `fx.timeScale` |
| obstacles-01 | Встречные автомобили | механика |
| obstacles-02 | Полицейские автомобили | механика |
| obstacles-03 | Разбитые автомобили | механика |
| obstacles-04 | Пешеходы | механика |
| obstacles-05 | Полицейские ограждения | механика |
| obstacles-06 | Взрывоопасные бочки | `fuelTank` |
| obstacles-07 | Деревья | `leafCut` |
| obstacles-08 | Заборы | `woodBurst` |
| obstacles-09 | Опоры мостов | `stoneChips` |
| obstacles-10 | Обломки сооружений | `stoneChips` |
| obstacles-11 | Мостовые отбойники | `stoneChips` |
| obstacles-12 | Водоёмы и льдины | `iceCrack` |
| driving-01 | Следы шин | `skidMarks` |
| driving-02 | Дым из-под колёс | `tireSmoke` |
| driving-03 | Примятая растительность | `grassTrail` |
| driving-04 | Восстановление растительности | механика |
| driving-05 | Поворот передних колёс | механика |
| driving-06 | Занос | `tireSmoke` |
| driving-07 | Вращение при столкновении | механика |
| driving-08 | Искры столкновения | `rimSparks` |
| driving-09 | Разлёт кузова | `armorChunks` |
| driving-10 | Разлёт стекла | `glassBurst` |
| driving-11 | Дым двигателя | `engineSmoke` |
| driving-12 | Возгорание автомобиля | `engineFire` |
| driving-13 | Свет фар | механика |
| driving-14 | Полицейские мигалки | механика |
| new-shots-01 | Трассирующие пули | `tracer` |
| new-shots-02 | Спиральный дым ракеты | `spiral` |
| new-shots-03 | Электрические разряды снаряда | `electric` |
| new-shots-04 | Искажение воздуха | `heatHaze` |
| new-shots-05 | Зажигательные снаряды | `incendiary` |
| new-shots-06 | Рикошет с изменением траектории | `ricochet` |
| new-shots-07 | Кассетные снаряды | `cluster` |
| new-shots-08 | Раскалённые гильзы | `hotShell` |
| new-shots-09 | Дым ствола | `barrelSmoke` |
| new-shots-10 | Огненные кольца | `fireRing` |
| new-shots-11 | Отдача оружия | `assets/extra/shot-interactions.mjs` → recoil |
| new-shots-12 | Освещение выстрелом | `muzzle` |
| new-shots-13 | Разрывы крыльев | `assets/extra/shot-interactions.mjs` → wingHole |
| new-shots-14 | Зелёная кровь | `greenBlood` |
| new-shots-15 | Фрагменты брони | `armorChunks` |
| new-explosions-01 | Объёмная ударная волна | `shockwave` |
| new-explosions-02 | Тепловое искажение | `heatHaze` |
| new-explosions-03 | Грибовидный дым | `mushroom` |
| new-explosions-04 | Горящие обломки | `burningDebris` |
| new-explosions-05 | Разлёт колёс | `flyingWheels` |
| new-explosions-06 | Взрыв бака | `fuelTank` |
| new-explosions-07 | Вторичные взрывы | `secondary` |
| new-explosions-08 | Наземный огонь | `groundFire` |
| new-explosions-09 | Волна пыли | `dustWave` |
| new-explosions-10 | Зелёная жидкость | `greenLiquid` |
| new-explosions-11 | Воронка | `crater` |
| new-explosions-12 | Комья земли | `soilChunks` |
| new-explosions-13 | Электрический взрыв | `electricExplosion` |
| new-explosions-14 | Светящиеся споры | `spores` |
| new-explosions-15 | Пригибание растительности | событие `blast` в `fx.onEvent` → игра пригибает траву |
| new-obstacles-01 | Дорожные ямы | механика |
| new-obstacles-02 | Болота | `bubbles` |
| new-obstacles-03 | Разрушенный асфальт | `groundCrack` |
| new-obstacles-04 | Провалы | `roadCollapse` |
| new-obstacles-05 | Нефтяные лужи | `oilTrail` |
| new-obstacles-06 | Падающие деревья | `woodBurst` |
| new-obstacles-07 | Катящиеся камни | `stoneChips` |
| new-obstacles-08 | Обрушение мостов | `woodBurst` |
| new-obstacles-09 | Бетонные заграждения | `stoneChips` |
| new-obstacles-10 | Трещины | `groundCrack` |
| new-obstacles-11 | Затопленная дорога | `splashSmall` |
| new-obstacles-12 | Движущиеся корни | механика |
| new-obstacles-13 | Деформированный металл | `armorChunks` |
| new-obstacles-14 | Коконы | `cocoonBurst` |
| new-obstacles-15 | Липкая масса | `growth` |
| new-driving-01 | Брызги грязи | `mudSplash` |
| new-driving-02 | Пылевые шлейфы | `dustTrail` |
| new-driving-03 | Водяные веера | `waterFan` |
| new-driving-04 | Колееобразование | `mudRuts` |
| new-driving-05 | Выброс камней | `gravel` |
| new-driving-06 | Деформация шин | механика |
| new-driving-07 | Подвеска | механика |
| new-driving-08 | Крен кузова | механика |
| new-driving-09 | Искры дисков | `rimSparks` |
| new-driving-10 | Кровавые следы | `bloodTracks` |
| new-driving-11 | Загрязнение кузова | механика |
| new-driving-12 | Стекание воды | `runoff` |
| new-driving-13 | Опавшие листья | `leavesTrail` |
| new-driving-14 | Подпрыгивание | механика |
| new-driving-15 | Разлёт растительности | `grassTrail` |
| combo-shots-01 | Фонтаны грязи от пуль | `mudImpact` |
| combo-shots-02 | Светящиеся пробоины металла | `metalHole` |
| combo-shots-03 | Вихревой след ракеты в тумане | `spiral` |
| combo-shots-04 | Срезание растительности дробью | `leafCut` |
| combo-shots-05 | Горящая дорожка огнемёта | `flamethrower` |
| combo-shots-06 | Каменная крошка от пуль | `stoneChips` |
| combo-shots-07 | Фрагменты панциря | `cocoonBurst` |
| combo-shots-08 | Распад повреждённого крыла | `assets/extra/shot-interactions.mjs` → wingHole |
| combo-shots-09 | Дымящиеся пробоины кузова | `metalHole` |
| combo-shots-10 | Искры повреждённого оборудования | `equipmentSparks` |
| combo-shots-11 | Отражения выстрелов в лужах | `muzzle` |
| combo-shots-12 | Раскалённые осколки | `burningDebris` |
| combo-shots-13 | Светящиеся органические попадания | `spores` |
| combo-shots-14 | Вихри дыма снарядов | `spiral` |
| combo-shots-15 | Разлёт спор | `spores` |
| combo-explosions-01 | Подводный взрыв | `waterBlast` |
| combo-explosions-02 | Взрыв болота | `swampBlast` |
| combo-explosions-03 | Кольцо волн на воде | `splashSmall` |
| combo-explosions-04 | Разрушение пластов асфальта | `roadCollapse` |
| combo-explosions-05 | Вращение взорванного кузова | механика |
| combo-explosions-06 | Катящиеся горящие колёса | `flyingWheels` |
| combo-explosions-07 | Отскакивающие обломки | `burningDebris` |
| combo-explosions-08 | Облако пепла | `ashCloud` |
| combo-explosions-09 | Рассеивание тумана | механика |
| combo-explosions-10 | Динамические тени вспышки | механика |
| combo-explosions-11 | Цепное разрушение ограждений | механика |
| combo-explosions-12 | Разрыв кокона | `cocoonBurst` |
| combo-explosions-13 | Обрушение дороги | `roadCollapse` |
| combo-explosions-14 | Поджигание травы обломками | `groundFire` |
| combo-explosions-15 | Оседающая копоть | `soot` |
| combo-obstacles-01 | Поглощающее болото | `bubbles` |
| combo-obstacles-02 | Крошащийся асфальт | `groundCrack` |
| combo-obstacles-03 | Расширяющиеся трещины | `groundCrack` |
| combo-obstacles-04 | Проваливающиеся мостки | `woodBurst` |
| combo-obstacles-05 | Пузырящаяся грязь | `bubbles` |
| combo-obstacles-06 | Перекати-поле | `dustDevil` |
| combo-obstacles-07 | Разрушаемые грибы | `growth` |
| combo-obstacles-08 | Наматывающиеся лианы | механика |
| combo-obstacles-09 | Лопающиеся наросты | `growth` |
| combo-obstacles-10 | Скользящие обломки | механика |
| combo-obstacles-11 | Растрескивающийся лёд | `iceCrack` |
| combo-obstacles-12 | Грязевые потоки | `bubbles` |
| combo-obstacles-13 | Раскачивающиеся знаки | механика |
| combo-obstacles-14 | Осыпающиеся провалы | `roadCollapse` |
| combo-obstacles-15 | Зарастающая дорога | механика |
| combo-driving-01 | Заполнение следов водой | `wake` |
| combo-driving-02 | Отлетающая грязь с колёс | `mudSplash` |
| combo-driving-03 | Водяной след | `wake` |
| combo-driving-04 | Пылевые вихри | `dustDevil` |
| combo-driving-05 | Дымящиеся следы торможения | `tireSmoke` |
| combo-driving-06 | Дрожание деталей | механика |
| combo-driving-07 | Искры днища | `rimSparks` |
| combo-driving-08 | Раскачивание бампера | механика |
| combo-driving-09 | Волны травы | механика |
| combo-driving-10 | Разлёт светлячков | `fireflies` |
| combo-driving-11 | Обтекание туманом | `fogFlow` |
| combo-driving-12 | Выброс комьев при пробуксовке | `gravel` |
| combo-driving-13 | Налипание органики | механика |
| combo-driving-14 | Следы масла | `oilTrail` |
| combo-driving-15 | Остывание тормозных дисков | `brakeGlow` |

## Все рецепты

| Рецепт | Название | Группа | Вид |
|---|---|---|---|
| `muzzle` | Вспышка выстрела | shots | разовый (play) |
| `tracer` | Трассирующая пуля | shots | разовый (play) |
| `spiral` | Ракета: спиральный дым | shots | разовый (play) |
| `electric` | Электрический разряд | shots | разовый (play) |
| `shockSpark` | Искра разряда | shots | разовый (play), служебный |
| `incendiary` | Зажигательное попадание | shots | разовый (play) |
| `ricochet` | Рикошет | shots | разовый (play) |
| `cluster` | Кассетный снаряд | shots | разовый (play) |
| `smallBlast` | Малый взрыв | explosions | разовый (play) |
| `hotShell` | Горячая гильза | shots | разовый (play) |
| `barrelSmoke` | Дым ствола | shots | разовый (play) |
| `fireRing` | Огненное кольцо | shots | разовый (play) |
| `flamethrower` | Огнемёт | shots | поток (start) |
| `greenBlood` | Зелёная кровь | shots | разовый (play) |
| `redBlood` | Кровь | shots | разовый (play) |
| `armorChunks` | Осколки брони | shots | разовый (play) |
| `stoneChips` | Каменная крошка | shots | разовый (play) |
| `mudImpact` | Фонтан грязи | shots | разовый (play) |
| `metalHole` | Раскалённая пробоина | shots | разовый (play) |
| `leafCut` | Срезанная листва | shots | разовый (play) |
| `explosion` | Взрыв | explosions | разовый (play) |
| `shockwave` | Ударная волна | explosions | разовый (play) |
| `mushroom` | Гриб | explosions | разовый (play) |
| `burningDebris` | Горящие обломки | explosions | разовый (play) |
| `flyingWheels` | Отлетающие колёса | explosions | разовый (play) |
| `fuelTank` | Взрыв бака | explosions | разовый (play) |
| `secondary` | Цепь взрывов | explosions | разовый (play) |
| `groundFire` | Огонь на земле | explosions | поток (start) |
| `dustWave` | Волна пыли | explosions | разовый (play) |
| `greenLiquid` | Ядовитая жижа | explosions | разовый (play) |
| `crater` | Воронка | explosions | разовый (play) |
| `soilChunks` | Комья земли | explosions | разовый (play) |
| `electricExplosion` | Электровзрыв | explosions | разовый (play) |
| `arcOut` | Дуга | explosions | разовый (play), служебный |
| `spores` | Светящиеся споры | explosions | разовый (play) |
| `waterBlast` | Подводный взрыв | explosions | разовый (play) |
| `swampBlast` | Взрыв болота | explosions | разовый (play) |
| `ashCloud` | Облако пепла | explosions | разовый (play) |
| `cocoonBurst` | Разрыв кокона | explosions | разовый (play) |
| `glassBurst` | Разлёт стекла | explosions | разовый (play) |
| `woodBurst` | Щепки | explosions | разовый (play) |
| `soot` | Оседающая копоть | explosions | разовый (play) |
| `embers` | Угли на ветру | explosions | поток (start) |
| `scatterFire` | Искры костра | explosions | разовый (play) |
| `dustTrail` | Пыль из-под колёс | driving | поток (start) |
| `tireSmoke` | Дым шин | driving | поток (start) |
| `skidMarks` | Следы шин | driving | поток (start) |
| `mudRuts` | Колея в грязи | driving | поток (start) |
| `bloodTracks` | Кровавый след | driving | поток (start) |
| `oilTrail` | Масляный след | driving | поток (start) |
| `mudSplash` | Брызги грязи | driving | поток (start) |
| `waterFan` | Водяной веер | driving | поток (start) |
| `gravel` | Гравий | driving | поток (start) |
| `rimSparks` | Искры диска | driving | поток (start) |
| `leavesTrail` | Опавшие листья | driving | поток (start) |
| `grassTrail` | Клочья травы | driving | поток (start) |
| `engineSmoke` | Дым двигателя | driving | поток (start) |
| `engineFire` | Горит двигатель | driving | поток (start) |
| `brakeGlow` | Раскалённые тормоза | driving | поток (start) |
| `wake` | Кильватерный след | driving | поток (start) |
| `runoff` | Стекающая вода | driving | поток (start) |
| `groundCrack` | Трещины | world | разовый (play) |
| `roadCollapse` | Провал дороги | world | разовый (play) |
| `iceCrack` | Лёд трескается | world | разовый (play) |
| `bubbles` | Пузыри болота | world | поток (start) |
| `fireflies` | Светлячки | world | поток (start) |
| `fogFlow` | Стелющийся туман | world | поток (start) |
| `dustDevil` | Пылевой вихрь | world | поток (start) |
| `steam` | Струя пара | world | поток (start) |
| `equipmentSparks` | Замыкание | world | разовый (play) |
| `splashSmall` | Всплеск | world | разовый (play) |
| `growth` | Споровый нарост | world | разовый (play) |
| `heatHaze` | Марево | world | разовый (play) |
