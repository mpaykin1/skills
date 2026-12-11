---
name: real-ascii-living-ink
description: Конвейер интеграции открытых графических технологий для кинематографического Real ASCII. В контексте проекта команда «делай» запускает следующий фактический шаг с сохранением прогресса.
version: 0.2.0
---

# REAL ASCII LIVING INK

Цель: живой монохромный 3D-мир с чернильным дымом, органическими силуэтами, тканями, волокнами, распадом материи, океаном, светом и микроглифами. Сохранять исходные модели, движение, геометрию, физику и художественное качество. Не заменять 3D текстовой картинкой.

## Новая архитектура v0.2.0 — художественный результат прежде технологий

Старое демо The Last Tree сохранено как техническая песочница, не художественный эталон. Счётчик 15/64 не обнуляется, но не считается художественной готовностью. Старый порядок A–F и все исторические «следующие компоненты» в журнале больше не управляют очередью. Единственный актуальный порядок — `art-plan.json`. Начать с A01: фигура в длинной одежде. Сначала собрать минимальную запускаемую сцену с этим главным объектом, затем A02/A03, а не ещё один ASCII-фильтр. Существующие библиотеки и ассеты остаются доступными; не переносить арку, окно и маятник в новый художественный мир лишь потому, что они уже изготовлены. Сохранять исходные файлы и последнюю рабочую сборку.

### Конвейер

1. Референс → конкретный кадр/сцена → силуэт и композиция → реальная детализированная геометрия и материал. Сначала проверять обычный 3D без ASCII. Для фигур не заменять тело плоской картинкой, капсулой или случайной моделью. Для пирамиды/сферы простая геометрия допустима там, где она является содержанием референса, не заглушкой.
2. Единый FrameLoop и система координат: физика → скелет/ткань → векторное поле ветра → гибкие кривые/ветви → GPU-адвекция плотности → эмиссия частиц → освещение/глубина/камера → один финальный ASCII-композит. Источники плотности привязаны к геометрии; коллизии из исходной геометрии. Поля и буферы переиспользуются, не создавать отдельный движок для каждого эффекта.
3. Четыре слоя: дальний горизонт/небо/дымка; средний план с фигурой, деревом или монументом и чернилами; ближние фактуры и частицы; экранная оптика и микроглифы. Светлые сцены используют светлый молочный фон и глубокие чёрные силуэты, морские/космические — соответствующие тёмные тональности. Не универсальный инверт на весь мир.
4. ASCII — последняя художественная адаптация, а не замена исходной графики. Плотность в целевом пресете 2–3 CSS px по ширине как исходная цель, высота примерно 1.45 ширины; адаптировать по экрану и читаемости. Глифы на поверхности/по контурам, фиксированный шум, отсутствие регулярных полос. Существующие семь режимов остаются в технической песочнице; новый художественный режим один по умолчанию, без видимого меню в презентации.
5. Оптимизация применяется с самого начала (общие ресурсы, instancing, LOD, culling, бюджет), но отдельные циклы компрессии и альтернативных библиотек запрещены до появления реального художественного результата. Альтернативные инструменты могут быть отложены/заменены с причиной: нельзя считать их установленными или закрытыми без фактического использования.

### Исполняемый порядок «делай»

- Перечитать актуальный SKILL.md и art-plan.json, проверить head SHA. Выполнить первый доступный незавершённый атом в порядке массива, зависимости которого имеют статус candidate или accepted; художественное ожидание не блокирует производство совместимых кандидатов, но не позволяет помечать зависимый атом accepted до приёмки всех его зависимостей. В первую очередь главная модель и её локальное движение; не блокировать всю работу отсутствием внешнего оценщика. При блокере указать причину и перейти к независимому атому. После двух проходов без видимого прироста менять метод/разбивать атом, сохраняя его ID и критерий.
- Сначала выбрать видимое изменение, затем нужный open source; проверить лицензии, закрепить версии, реально интегрировать в общий runtime или офлайн-конвейер. Не засчитывать установку npm, изменение README, новый переключатель или скачивание за художественный прогресс.
- Каждый проход сохраняет работающую автономную сцену и проверяет старые функции. Техническая интеграция может быть зачтена отдельно; художественный атом имеет статусы todo / in_progress / candidate / accepted / blocked. Candidate требует действующий HTML и измеряемую видимую реализацию критерия. Accepted требует сопоставления с конкретными кадрами и подтверждённого художественного допуска; при отсутствии допуска остаётся candidate, но следующий совместимый атом разрешён. Не заявлять соответствие по одним числам, изменению хеша или отсутствию WebGL-ошибок.
- Перед выпуском запускать `node art-gate.mjs`. Скрипт проверяет целостность плана и основания зачёта, не подменяет художественную оценку. Проверять каждый кандидат в двух ориентациях и на нескольких фазах движения, не подменять анимацию движением камеры. Для технических измерений применять контроль силуэта IoU при сопоставимом ракурсе, распределения яркости, плотности тонких линий, направления контуров, пространственной частоты сетки, локальных деформаций и эмиссии. Метрики — диагностика, не автоматическое доказательство сходства с видео. Сравнивать одинаковые кадры/ROI и маски; без сопоставимого ракурса/разметки не выдумывать баллы. Для финального художественного допуска использовать поассетные критерии META LIVE HTML STANDARD, минимум 70% по каждому применимому объекту, без усреднения плохих объектов; если такой допуск не подтверждён — unchecked.
- Каждая видимая анимация должна иметь собственный источник движения, независимые фазы и контроль контактов. Техническая проверка: 390×844 и 844×390, реальные изменяющиеся кадры, без ошибок JS/WebGL, ноль внешних HTTP-запросов, сохранение управления. Не обещать FPS на iPhone без измерения. Применять META LIVE HTML STANDARD, animated-world-guard, solid-motion-guard, 30 правил оптимизации по применимости.
- Каждый запуск выдаёт скачиваемый HTML (вложение релиза или файл чата), не raw.githubusercontent.com. Новая художественная сцена отдельным файлом art-demo.html, техническое demo.html сохраняется. Сохранять проверенную сборку в текущей lab-ветке, не менять main/meta6. Не публиковать пользовательский видеофайл без отдельного разрешения.
- Краткий итог: сколько художественных атомов accepted / всего, сколько candidates, сколько осталось; техреестр V/64 отдельно; следующий видимый атом; ссылка на HTML. Счётчики считать из строк реестра и manifest, не из журнала. До финальной приёмки называть результат демонстрацией, не готовой игрой.

### Актуальный план (29 художественных атомов)

**A. Художественная основа — 7 атомов**

- A01: Чёрная человеческая фигура в длинной одежде: детальная 3D-модель, крупный план. Кадры: 0–1, 6, 14, 18, 26–28 с. Компоненты: 24, 25, 26, 27, 37, 38. Критерий: Реальный силуэт, тело, одежда, мягкие неоднородные границы; никакой замены капсулой.
- A02: Бескрайняя светлая пустошь, рельеф и низкий горизонт. Кадры: 6–8, 26–28 с. Компоненты: 30, 49. Критерий: Пространственная глубина, читаемая фигура на светлом фоне, независимые дальние ориентиры.
- A03: Монохромный свет и чернильные материалы без ASCII. Кадры: 0–6, 22–34 с. Компоненты: 43, 44, 45. Критерий: Чёрный силуэт, светлый фон в соответствующих сценах, сохранённые тонкие формы и локальный контраст.
- A04: Органическое искривлённое дерево с разветвлённой кроной. Кадры: 8–10, 22–24, 30 с. Компоненты: 24, 33, 34, 35. Критерий: Неровный ствол, ветви различной толщины, без симметричной заготовки; силуэт сопоставлен с кадром.
- A05: Чёрная пирамида, отражение и вертикальная композиция. Кадры: 2–4, 12, 38 с. Компоненты: 36, 49. Критерий: Пирамида в масштабе пустоши и её отражение, а не декоративный объект на острове.
- A06: Чёрная сфера и тонкие геометрические знаки. Кадры: 32–34 с. Компоненты: 23, 30. Критерий: Левитация, тонкие кольца, оси и штрихи; не яркая луна.
- A07: Волокнистый кокон с тёмным ядром. Кадры: 16, 20 с. Компоненты: 24, 29, 30, 23. Критерий: Объёмная форма из индивидуальных кривых, просветы и глубина.

**B. Живые фигуры и волокна — 5 атомов**

- B01: Анатомически согласованная скелетная анимация фигуры. Кадры: 6, 18, 26–28 с. Компоненты: 24, 31, 61. Критерий: Локальная поза и движение тела, не сдвиг целой модели; сохранены пропорции.
- B02: Длинная ткань с ветром и столкновением с телом. Кадры: 0, 14, 18, 28 с. Компоненты: 24, 28, 30, 32. Критерий: Деформация ткани в нескольких независимых точках, нет прохода ткани сквозь тело.
- B03: Тысячи тонких гибких волокон вокруг фигуры. Кадры: 0, 14, 28 с. Компоненты: 24, 29, 23, 14, 20. Критерий: Цель 1000+ кривых в полном пресете, LOD по бюджету; корни закреплены, концы независимы, нет синхронного покачивания.
- B04: Общее поле ветра, турбулентности и воздействия. Кадры: 0–38 с. Компоненты: 14, 15, 20. Критерий: Ткань, волокна и будущие частицы получают один пространственный вектор скорости, разные локальные фазы.
- B05: Живые ветви, волокнистый кокон и органические деформации. Кадры: 10, 16, 20, 22–24, 30 с. Компоненты: 16, 18, 30. Критерий: Локальная гибкость ветвей/волокон, устойчивые корни и ядро; исходная геометрия сохранена.

**C. Живая чернильная материя — 6 атомов**

- C01: GPU-симуляция чернильного потока с завихрениями. Кадры: 2–4, 8, 12, 24, 32–34, 38 с. Компоненты: 08, 14, 15, 20. Критерий: Адвекция, вихри, рассеивание; плотность переносится полем скорости, не анимируется смещением картинки.
- C02: Объёмные дымовые облака и тёмная полупрозрачная материя. Кадры: 2–4, 12, 24, 32–34 с. Компоненты: 09, 10, 11, 12. Критерий: Пространственные слои/объём, окклюзия, неодинаковая плотность и мягкие края; не плоский спрайт.
- C03: Независимые частицы и чернильные брызги. Кадры: 2–4, 10, 12, 32–34 с. Компоненты: 13, 19, 22. Критерий: Согласованная эмиссия, перенос и затухание, движение частиц относительно объёма.
- C04: Распад формы и сборка материи. Кадры: 12, 24, 30–34 с. Компоненты: 20, 21, 16, 18. Критерий: Собственный плавный цикл; обратная сборка — выбранная механика, не утверждение о точном монтаже видео; форма восстанавливается без телепортации.
- C05: Световые нити, разряды и импульсы внутри чернил. Кадры: 10, 24, 28 с. Компоненты: 19, 23, 16. Критерий: События привязаны к мировой позиции и плотности, локально освещают материю.
- C06: Согласование чернил с фигурой, деревом, пирамидой и сферой. Кадры: 0–38 с. Компоненты: 17, 20, 32. Критерий: Поля используют общие координаты и часы; эмиссия привязана к реальным формам.

**D. Море, атмосфера и кино — 4 атомов**

- D01: Бескрайнее тёмное море, разные масштабы волн. Кадры: 36 с. Компоненты: 39, 40, 41, 42. Критерий: Один океанический backend, нерегулярные волны, блики и отражения; без одинаковых полос.
- D02: Объёмная дымка и светорассеяние по глубине. Кадры: 2–6, 16, 20, 32–36 с. Компоненты: 11, 12, 43, 44, 45. Критерий: Дальний, средний и ближний планы разделены, глубина и окклюзия сохранены.
- D03: Кинематографическая оптика и мягкие контуры. Кадры: 6, 12, 16, 20, 26 с. Компоненты: 43, 44, 46. Критерий: Управляемая глубина резкости, мягкое размытие и локальный контраст; мелкие волокна не исчезают.
- D04: Шесть цельных сцен и плавные переходы камеры. Кадры: 0–38 с. Компоненты: 46. Критерий: Фигура, пирамида, дерево, кокон, сфера, море: каждая реально отрисована, переходы не заменены статичными кадрами.

**E. Real ASCII как художественный материал — 4 атомов**

- E01: Микроглифы с направлением по форме и поверхности. Кадры: весь референс: адаптация в ASCII. Компоненты: 02, 03, 04, 05, 06, 07, 50, 51, 52, 53, 54, 55. Критерий: Один основной режим, мелкая сетка, тонкие ветви/волокна читаются; дополнительные шейдеры только по доказанной пользе.
- E02: Органические полутона, стабильный Blue Noise и скрытая сетка. Кадры: весь референс: адаптация в ASCII. Компоненты: 47, 48, 54, 55. Критерий: Нет регулярных полос, одинакового ритма глифов, дрожания при статичной камере; сохранить чёрный и белый.
- E03: Чернильное растекание и SDF-морфинг, привязанные к материи. Кадры: адаптация образа живых чернил. Компоненты: 04, 08, 50. Критерий: Эффект изменяется вместе с потоком; полный InkBleed или более эффективный совместимый аналог, не просто ореол.
- E04: Сопоставление исходного 3D и финального ASCII. Кадры: все шесть сцен. Компоненты: 01, 64. Критерий: Силуэт, микродетали и движение сохранены; итоговый режим не набор фильтров.

**F. Оптимизация и выпуск — 3 атомов**

- F01: Оптимизация геометрии, текстур и анимаций без потери эталона. Кадры: все сцены. Компоненты: 56, 57, 58, 59, 60, 61, 63. Критерий: Измерение до/после на одном ракурсе и качестве; не заменять исходные модели.
- F02: Измерение GPU/CPU, адаптивный бюджет и реальный мобильный FPS. Кадры: все сцены. Компоненты: 62, 64. Критерий: Портрет/альбом, фактический телефон; цель 30 FPS, без удаления ключевых деталей. Если устройства нет — unchecked.
- F03: Единая автономная демонстрация, художественная приёмка и скачивание. Кадры: все сцены. Компоненты: 01, 64. Критерий: Все обязательные атомы приняты, сравнение с референсом, offline, без внешних запросов, скачиваемое HTML-вложение.

Возможные дополнительные компоненты (из прежнего списка) проверяются по мере необходимости, не являются причиной остановки художественной работы. Все 64 позиции сохраняются в реестре. В новом плане 29 атомов; ни один ещё не принят по художественному эталону. Техническая песочница 15/64 сохраняется, 49 позиций требуют проверки/интеграции или обоснованной замены. Следующий атом A01.

## Реестр

64 позиции из исходного перечня: внешние проекты, встроенные функции Blender/Three.js и внутренний Meta Optimization Runtime. Это не 64 независимых npm-пакета. Ссылки — кандидаты для проверки, а не гарантия существования или лицензии.

Статусы: U = не проверено; P = выбран/в работе; I = установлен и подтверждён, ещё не интегрирован; V = интегрирован и проверен в целевой цепочке; B = блокер; A = обоснованная альтернатива/замена (не засчитывать как V, пока замена не интегрирована и не проверена). Для каждой позиции при изменении добавить версию, лицензию, путь интеграции, ссылку на демо/коммит и зависимости. V подразумевает установку либо фактически используемый встроенный механизм. Считать только по строкам, а не по декларации.

| ID | Компонент | Источник | Статус |
|---|---|---|---|
|01|Three.js|https://github.com/mrdoob/three.js|V|
|02|Emil Widlund ASCII|https://github.com/emilwidlund/ASCII|V|
|03|Isladjan ASCII|https://github.com/isladjan/ascii|V|
|04|Morphing ASCII Shader|https://github.com/niccolofanton/morphing-ascii-shader|V|
|05|ASCII-FX|https://github.com/Amir-Abushanab/ascii-fx|V|
|06|AuraASCII|https://github.com/sunilgentyala/auraascii|V|
|07|Asciify|https://github.com/sister-software/asciify|U|
|08|WebGL Fluid Simulation|https://github.com/PavelDoGreat/WebGL-Fluid-Simulation|U|
|09|OpenVDB|https://github.com/AcademySoftwareFoundation/openvdb|U|
|10|Mantaflow|https://mantaflow.com/|U|
|11|Clouds Sim|https://github.com/frmlinn/clouds-sim|U|
|12|Three.js Volume Renderer|https://github.com/Donitzo/three.js-volume-renderer|U|
|13|Fluid Particles|https://github.com/PSCactux/fluid-particles|U|
|14|WebGL Noise|https://github.com/ashima/webgl-noise|U|
|15|glNoise|https://github.com/FarazzShaikh/glNoise|U|
|16|Shader Park|https://github.com/shader-park/shader-park-core|U|
|17|glslify|https://github.com/glslify/glslify|U|
|18|Gray Scott 3D|https://github.com/dueyama/gray-scott-3d|U|
|19|Three Quarks|https://github.com/Alchemist0823/three.quarks|U|
|20|GPUComputationRenderer|https://threejs.org/docs/pages/GPUComputationRenderer.html|U|
|21|Three.js Tinkering|https://github.com/rami-maalouf/threejs-tinkering|U|
|22|Three Particles|https://github.com/NewKrok/three-particles|U|
|23|MeshLine|https://github.com/pmndrs/meshline|U|
|24|Blender|https://github.com/blender/blender|V|
|25|MakeHuman|https://github.com/makehumancommunity/makehuman|U|
|26|MPFB|https://github.com/makehumancommunity/mpfb2|U|
|27|CharMorph|https://github.com/Upliner/CharMorph|U|
|28|Blender Cloth|Blender builtin|U|
|29|Blender Hair Curves|Blender builtin|U|
|30|Blender Geometry Nodes|Blender builtin|U|
|31|Ozz Animation|https://github.com/guillaumeblanc/ozz-animation|U|
|32|Rapier|https://github.com/dimforge/rapier|V|
|33|Sapling Tree Gen|https://projects.blender.org/extensions/add_curve_sapling|U|
|34|Space Colonization|https://github.com/jasonwebb/space-colonization|U|
|35|Proctree|https://github.com/supereggbert/proctree.js|U|
|36|Three BVH CSG|https://github.com/gkjohnson/three-bvh-csg|V|
|37|PyMeshLab|https://github.com/cnr-isti-vclab/PyMeshLab|U|
|38|Instant Meshes|https://github.com/wjakob/instant-meshes|U|
|39|FFT Ocean|https://github.com/jbouny/fft-ocean|U|
|40|SeedOcean|https://github.com/reed-soul/SeedOcean|U|
|41|Abyssal Ocean|https://github.com/squall01337/abyssal-ocean|U|
|42|Natural Disasters|https://github.com/Token-Gremlin/natural-disasters|U|
|43|Postprocessing|https://github.com/pmndrs/postprocessing|U|
|44|Realism Effects|https://github.com/0beqz/realism-effects|U|
|45|N8AO|https://github.com/N8python/n8ao|U|
|46|Theatre.js|https://github.com/theatre-js/theatre|U|
|47|Blue Noise|https://github.com/MomentsInGraphics/BlueNoise|U|
|48|Free Blue Noise Textures|https://github.com/Calinou/free-blue-noise-textures|U|
|49|Material Maker|https://github.com/RodZill4/material-maker|U|
|50|MSDFgen|https://github.com/Chlumsky/msdfgen|U|
|51|FreeType|https://gitlab.freedesktop.org/freetype/freetype|U|
|52|Iosevka|https://github.com/be5invis/Iosevka|U|
|53|JetBrains Mono|https://github.com/JetBrains/JetBrainsMono|U|
|54|Glyph|https://github.com/Codeptor/glyph|U|
|55|FX|https://github.com/mblode/fx|U|
|56|Meshoptimizer|https://github.com/zeux/meshoptimizer|V|
|57|glTF Transform|https://github.com/donmccurdy/glTF-Transform|V|
|58|Basis Universal|https://github.com/BinomialLLC/basis_universal|V|
|59|Three Mesh BVH|https://github.com/gkjohnson/three-mesh-bvh|V|
|60|Draco|https://github.com/google/draco|V|
|61|ACL|https://github.com/nfrechette/acl|U|
|62|Spector.js|https://github.com/BabylonJS/Spector.js|U|
|63|fflate|https://github.com/101arrowz/fflate|U|
|64|Meta Optimization Runtime|https://github.com/mpaykin1/skills/tree/lab/meta-optimization-runtime-v010/packages/meta-optimization-runtime|V|

Примечание: исходный порядок отменён. Реестр является каталогом кандидатов, а не очередью. Актуальный порядок — art-plan.json.

## Технический прогресс (не художественная готовность)

- Всего: 64 позиции.
- Установлено подтверждённо (I+V): 15.
- Интегрировано и проверено в демонстрационной цепочке (V): 15.
- Осталось закрыть: 49.
- Не проверено (U): 49.
- Блокеры (B): 0 выявленных.
- Реальное наличие ранее установленных библиотек неизвестно до инвентаризации.
- Демо: demo.html (автономное, визуально проверено в Chromium на Windows).

## Журнал

2026-12-06 — создан скилл и начальный реестр. Установка не выполнялась. Следующий шаг: аудит имеющихся Real ASCII модулей и интеграция первого незавершённого совместимого компонента.

2026-12-06 — аудит Real ASCII: package.json фиксирует three 0.160.0, но наличие npm-строки не засчитано как установка. В demo.html встроены оригинальный Three.js r160 (MIT, LICENSE.three.txt) и Meta Optimization Runtime из b46fdee6b0dc98ea145a55831431099b433a45db (внутренний модуль владельца). Общие Quality/FrameLoop/noise2 управляют сценой и финальным GPU ASCII-проходом; обе позиции I до браузерной проверки. Следующий шаг: визуальная проверка, затем продолжение очереди. Внешних CDN нет.

2026-12-06 — первый офлайн-запуск 390×844 выполнен на Windows, сцена отрисовалась; скорректированы контраст и освещение, встроен собственный spatial converter Real ASCII (three-ascii.mjs + surface.mjs из текущей ветки). Он накладывает глифы в координатах моделей, а экранный проход дополняет атмосферу. Повторная проверка ожидается.

2026-12-06 — V для 01 и 64: офлайн HTML из 45c23fbfdc8c01cbc40e7d585dc0cc5551ffa18f отрисован в Chromium, снимки 390×844 и 844×390 визуально просмотрены, второй кадр 844×390 показывает изменение воды и частиц. Three r160 + META Quality/FrameLoop/noise2 + существующий пространственный Real ASCII совместно работают. Физический мобильный FPS и все 30 оптимизаций не подтверждены, художественный эталон ещё не достигнут. Блокер локальной установки в облачном контейнере: DNS недоступен; использован встроенный исходник и проверка на Windows. Дальше: продолжить аудит 24/Blender, 32/Rapier и очереди согласно плану; не считать существующий пространственный ASCII отдельной новой позицией из 64.

2026-12-06 — Blender 5.1.2 (ec6e62d40fa9, GPL-2.0-or-later, только офлайн) найден на Windows и реально использован для генерации готической арки. Исходник build_shrine.py, 2076 исходных вершин, GLB 76532 байта, три объединённых материала; GLB встроен в demo.html и сохранён как assets/shrine.glb.b64. Статический GLB-адаптер передаёт геометрию/нормали в тот же Three.js + Real ASCII + META Runtime. I до повторной визуальной проверки.

2026-12-06 — 24 Blender V: GLB из 70417ac49433c1f89ca51f7e70445111260ed181 виден в офлайн Chromium на Windows в обоих разрешениях 390×844 и 844×390. Существующие дерево, океан, частицы и Real ASCII сохранены; новая арка использует те же свет, туман, GPU-рендер и пространственные глифы. На портретном экране край арки близок к границе кадра; пользовательская орбита позволяет изменить ракурс. Тест на физическом телефоне и мобильный FPS не выполнены. Следующий компонент 32 Rapier: физика без второго цикла симуляции. Всего V=3, U=61.

2026-12-06 — 32 Rapier V: @dimforge/rapier3d-compat 0.17.3, Apache-2.0, встроенный ESM/WASM с pinned integrity (dependencies-rapier.json). Один физический мир в META FrameLoop 1/60, пять статических trimesh-коллайдеров из фактической геометрии острова, дерева и арки; динамический резной маятник с convex hull, сферическим шарниром, CCD и ветром. Render использует физические transforms; касание маятника даёт импульс. Проверено file:// в Chromium на Windows: 390×844 и 844×390, изменение позиции 0.63 м за 61 физический шаг, ошибка шарнира 0.000033 м, JS/WebGL console errors 0. Скорректирована портретная камера для сохранения арки. Мобильный FPS, полное испытание столкновений и touch на физическом телефоне не проверены; это демонстрация, не готовая игра. Всего V=4, U=60. Следующий компонент 36 Three BVH CSG.

2026-12-06 — 36 Three BVH CSG 0.0.16 и 59 Three Mesh BVH 0.8.0 V, MIT. Закреплены версии и integrity, лицензии приложены. CSG 0.0.18 требует Three >=0.179.0, поэтому сохранён совместимый r160 и CSG 0.0.16. Офлайн assets/build_rose.mjs выполняет булево вычитание 7 отверстий, независимая проверка MeshBVH подтверждает проходимость отверстий и непроходимость камня. Результат 3480 треугольников встроен в HTML и передаётся в общий Real ASCII, а Rapier создаёт trimesh из той же геометрии. В Chromium file:// все 7 лучей через отверстия не встретили коллайдер, два луча в камень встретили; обе ориентации отрисованы, маятник движется, ошибок JS/WebGL нет. BVH и CSG используются в офлайн-конвейере, не добавляют CPU-вычислений в кадре; динамическое разрушение в runtime не реализовано. Мобильный FPS не измерен. Всего V=6, U=58. Следующий компонент 56 meshoptimizer: уплотнение и оптимизация запечённой геометрии.

2026-12-07 — 56 Meshoptimizer 0.22.0 V (MIT, версия и integrity в dependencies-meshoptimizer.json). assets/optimize_rose.mjs объединяет только побитово одинаковые вершины с нормалями, применяет reorderMesh и lossless кодеки; встроенный WASM-декодер запускается один раз. Исходник CSG сохранён. 10440 → 5630 вершин, все 3480 треугольников сохранены, исходные данные 250560 → 65893 байта (−73.7%), распакованные GPU-буферы 156000 байт (−37.7%), весь HTML 3586565 → 3367041 байта (−6.1%) с декодером. Проверено побитовое совпадение атрибутов и множества ориентированных треугольников, 7 открытых отверстий и 2 твёрдых участка Rapier, движение маятника, обе ориентации Chromium file://, без ошибок консоли. FPS физического телефона не измерен; оптимизировано только окно, остальные модели сохранены. V=7, U=57. Далее 57 glTF Transform для оптимизации Blender GLB.

2026-12-07 — 57 glTF Transform 4.2.1 V (core/functions/extensions, MIT, версии и integrity закреплены). assets/optimize_shrine.mjs выполняет dedup/reorder и EXT_meshopt_compression без quantize/simplify; исходный Blender GLB сохранён. 76532 → 51132 байта (−33.2%); 3968 ориентированных треугольников, позиции/нормали, материалы и трансформации совпадают после декодирования. В HTML один ранее встроенный MeshoptDecoder обслуживает обе модели; GLB bufferViews распаковываются однократно. Весь HTML 3367041 → 3333877 байт (−1.0%). Chromium file://: обе ориентации проверены, маятник движется, 7 отверстий CSG открыты, 2 участка блокируют лучи Rapier, ошибок консоли нет. FPS физического телефона не измерен. V=8, U=56. Далее 58 Basis Universal: сжатие текстур при наличии подходящих текстурных ассетов.

2026-12-07 — 58 Basis Universal 1.16.4 V (Apache-2.0, upstream 900e40fb5d2502927360fe2f31762bdbb624455f; хеши SDK в dependencies-basis.json). assets/build_moon.cjs генерирует оригинальную фактуру луны 512×256, кодирует ETC1S. RGBA 524288 → 14229 байт (−97.3%, PSNR 45.30 dB по серому каналу). Встроенный транскодер выполняется один раз, BC1 в Chromium 65536 байт GPU-данных (−87.5% против RGBA), принудительный RGBA fallback проверен; ETC/ASTC ветки не проверены на устройствах. Атласы ASCII не сжимаются. Прежние модели, маятник, коллизии и обе ориентации проверены file://; 7 отверстий проходимы, 2 участка блокируют луч; ошибок WebGL/JS нет. HTML 3333877 → 4063930 байт (+21.9%) из-за встроенного WASM и новой текстуры; выгода масштабируется при повторном использовании декодера, не заявлять ускорение FPS. Физический телефон не проверен. V=9, U=55. Далее 60 Draco: оценить независимый альтернативный путь импорта моделей без дублирования компрессии Meshopt.

2026-12-07 — 60 Draco 1.5.7 V (Apache-2.0, pinned npm integrity). assets/import_draco.cjs выполняет офлайн DRC encode/decode и проверку точных ориентированных треугольников и нормалей. 250560 → 156030 байт (−37.7%) в DRC; дальнейший импорт в Meshopt даёт 65893 байта, побитово идентичный прежнему payload. Все 3480 треугольников сохранены. Draco используется только в импортном конвейере, не добавляет второй браузерный WASM и не ускоряет FPS сам по себе. HTML изменился на 1 байт из-за номера главы. Chromium file://: две ориентации, движение маятника, 7 отверстий и 2 твёрдых участка Rapier проверены, ошибок нет. Новые визуальные объекты не добавлены. V=10, U=54. Далее 02 Emil Widlund ASCII: исследовать совместимость GPU-символизации с текущим Real ASCII, без замены исходных материалов и анимаций.

2026-12-07 — 02 Emil Widlund ASCII 1.0.0 V, upstream e0ef82c08610aeaa2c6fd06fd242bdc10fd25951; MIT указан автором в package.json, отдельный LICENSE отсутствует, атрибуция и неизменённый исходник в vendor/widlund-ascii. mainImage и 16×16 атлас адаптированы к существующему fullscreen GPU pass без EffectComposer/React/нового Three. INK использует гамму, градиент контура, фиксированный пространственный dithering, подавление лишних глифов в тенях; прежний ASCII и 3D сохранены. Проверены file:// Chromium 390×844/844×390, переключение INK→ASCII→3D→INK, движение маятника и 7 отверстий Rapier; ошибок JS/WebGL нет. FPS физического телефона не измерен, художественный эталон ещё не достигнут. V=11, U=53. Следующий компонент 03 Isladjan ASCII.

2026-12-07 — 03 Isladjan ASCII 1.0.1 V, upstream bc53507c6d4ccadf23721d1c415d019ad1294c03, MIT (vendor/isladjan-ascii/LICENCE, оригинальный исходник сохранён). Адаптированы прозрачность нулевого глифа и параметр шрифта в существующий Widlund pass; новый ETCH накладывает символы поверх исходной объёмной светотени, без второго composer, движка или атласа. Старые INK/ASCII/3D сохранены. HTML +1708 байт. Chromium file://: 390×844/844×390, цикл ETCH→INK→ASCII→3D→ETCH, движущийся маятник, 7 проёмов и 2 твёрдых участка Rapier проверены, ошибок JS/WebGL нет. FPS физического телефона не измерен, художественный эталон ещё не достигнут. V=12, U=52. Далее 04 Morphing ASCII Shader.

2026-12-07 — 04 Morphing ASCII Shader / evolving-ascii-shader 1.0.1 V, MIT, upstream ec44898757086d74f42dea9b1a13436ad5af0ec9. Оригиналы и LICENSE в vendor/morphing-ascii-shader. EDT/SDF-атлас и магнитная интерполяция формы, экспоненциальная память ячеек и направленные контуры Sobel адаптированы к Three r160 без нового EffectComposer. MORPH использует два малых RGBA8 ping-pong RT (один тексель на ячейку), один update на кадр только в MORPH, финальный общий проход, локальный мягкий SDF-ореол; оригинальный 64-tap InkBleed не подключён. Сброс памяти при смене режима, размера/качества, drag и длинном разрыве. Проверены Chromium file:// в обеих ориентациях, смена пяти режимов, реальные меняющиеся данные памяти и ненулевая активность morph/контуров, движение маятника, семь проёмов и два твёрдых участка Rapier, ошибки WebGL/JS 0. Все прежние режимы, модели и анимации сохранены; FPS телефона и соответствие художественному эталону не подтверждены. V=13, U=51. Далее 05 ASCII-FX.

2026-12-07 — 05 ASCII-FX V: @ascii-fx/core 0.11.0 (MIT, npm integrity закреплена), upstream d190bfd4caa76d9a842b769ea582fa9c9197d8b7. Оригинальный matchBand structural-v1 офлайн создал 768 записей LUT (512 бинарных паттернов 3×3, развёрнутых в 8×8, и 256 уровней яркости). 25 глифов Geist Mono из upstream профиля, лицензия OFL приложена. STRUCT на GPU использует приближённый 3×3 matcher, стабильный dithering плоских зон и общий cell-resolution RT с MORPH; это не точный structural-v1 для произвольных живых кадров. Без CPU readback в runtime, без нового composer. Chromium file://: все 25 глифов реально используются, недопустимых индексов 0, данные кадров меняются, обе ориентации и 6 режимов проверены, ошибок JS/WebGL 0; маятник движется и 7 проёмов Rapier сохранены. Мобильный FPS не измерен, художественный эталон не достигнут. V=14, U=50. Далее 06 AuraASCII.

2026-12-08 — 06 AuraASCII 0.1.0 V, MIT, upstream ece8e1be3326a82908f212b0aeed1bdd5b778a41. Исходные GLSL и LICENSE сохранены в vendor/auraascii. Оригинальные Sobel и luminance-edge blend адаптированы к общему cell-resolution RT и SDF-атласу, без дополнительного Three.js или React. Режим AURA: направление контуров, мелкие детали, непрерывное смешение соседних глифов. Chromium file://: 390×844/844×390, семь режимов, ненулевые изменяющиеся данные границ, ошибки JS/WebGL 0, внешние HTTP-запросы 0, физика и семь отверстий сохранены. FPS телефона не измерен. V=15, U=49. Далее 07 Asciify.

Обязательная выдача: не использовать raw.githubusercontent.com как пользовательскую ссылку на HTML. При каждом выпуске предоставлять скачиваемый самостоятельный .html как вложение релиза либо файл чата, а не страницу исходного кода. Для релизов использовать отдельный тег living-ink-preview-vNNN, prerelease, не изменять основную ветку. Проверять наличие вложения и совпадение его байтов со сборкой.

2026-12-08 — v0.2.0: по сравнению с пользовательским видео прежняя техническая сцена не принята художественно. Перестроены порядок работы, критерии и независимый художественный реестр; сохранены demo.html и 15 подтверждённых интеграций. Новый следующий атом A01, художественный прогресс 0/29.

2026-12-09 — art-first preview The Mourner: A01/A02/A03/B03 candidate (not accepted), 0/29 accepted, 4 candidates. Real Blender hooded figure, pale wasteland, dark fabric, 1650 anchored animated strands and 135 gauze ribbons, shared Three.js + META FrameLoop and flow field, provisional subtle ASCII composite. Technical demo.html unchanged, V=15/64. Cloth collision and skeletal rig not complete; remaining five scenes, fluid simulation, full artistic acceptance and device FPS are outstanding. Next available new artistic atom A04, while candidate review remains nonblocking. art-demo.html is the new presentation. Asset sources retained.

2026-12-11 — A04 candidate: crooked black tree (417 branch/root paths, 32820 triangles), shared spatial wind field for branch motion, 4400 local particles from branch junctions; automatic camera transition between original mourner and tree. Existing figure, 1650 fibers and 135 ribbons preserved. Offline Chromium both orientations verified; no JS/WebGL errors or external requests. Twig aliasing and imperfect portrait framing remain; particle wisps are not a fluid simulation. B05, C01 and C02 not credited. Art: 5 candidates, 24 not yet implemented, 0 accepted /29; technical 15/64 unchanged. Next A05 black pyramid and reflection. Downloadable preview v002.

2026-12-11 — A05 candidate: black pyramid with real planar reflection, moving ripple distortion, evolving raymarched ink density and 5200 particles, three continuous camera scenes. Figure and tree retained. Chromium file:// two orientations, changing frames, reflection rendered and zero JS/WebGL errors/external requests. The plume is analytic rather than fluid simulated, so C01/C02/C03 not credited. Art: 6 candidates, 23 not yet implemented, 0 accepted /29; technical 15/64 unchanged. Next A06 black sphere and fine geometric signs. Downloadable art preview v003.

2026-12-11 — A06 candidate: Black Sun, 6768-triangle floating obsidian sphere, 389 thin geometric line segments, 6000 animated particles, analytic volumetric ink density, four camera scenes. All four shots launched offline in portrait; sphere also landscape, real changing frames, no JS/WebGL errors or external HTTP requests. No fluid solver or new OSS credited. Full camera loop seam and actual iPhone FPS untested. Art: 7 candidates, 22 not implemented, 0 accepted /29; technical 15/64 unchanged. Next A07 fibrous cocoon. Downloadable preview v004.

2026-12-11 — A07 candidate: living cocoon with 4300 independent GPU curves (248800 segments), two eroded nuclei, pale rings, central volumetric haze. Fifth scene added, prior four preserved, landscape edge fixed by wider ground and matching fog. Offline Chromium: five shots, two orientations for cocoon, changing frames, no JS/WebGL errors/external requests. Curves use analytic deformation rather than strand collision simulation. Reference acceptance and mobile FPS unconfirmed. Art: 8 candidates, 21 not implemented, 0 accepted/29. Technical 15/64 unchanged. Next B01 skeletal animation of the mourner. Downloadable preview v005.

## HYBRID × Atlas × Lithium: компактная архитектура (2026-12-11)

По запросу пользователя: сохранить исходные модели, художественные сцены и анимации; доставлять процедурные рецепты вместо массивов вершин, когда измеренная реконструкция соответствует исходнику. Исходные .blend и mesh.json сохранять вне автономного HTML. Не заменять авторские объекты упрощёнными. Сжатие не считать новым художественным атомом. Полная замена Three.js пока не выполнена; упакованный движок остаётся в текущем релизе. Цель следующего шага — совместимый минимальный WebGL2 backend Atlas/Lithium с сохранением shader uniforms, passes, blending, instancing, reflection и всех пяти сцен. Проверять паритет на фиксированном времени до удаления резервного backend. Сохранять возможность отката на предыдущие выпуски. Следующий производственный шаг: M03, перенос рендеринга геометрии/материалов, затем M04 и M05; художественный план из 29 атомов не меняется, B01 остаётся следующим художественным атомом.

M01 завершён: JavaScript-реконструкция исходной фигуры из профилей/кривых; 20 частей, 30897 вершин, 61084 треугольника; все индексы совпали; max delta positions 1.238e-7, max normal angle 0.02981 deg. M02 завершён: автономная gzip-упаковка с DecompressionStream; HTML 2228255 -> 265277 байт. Chromium file://: 5 сцен, исходные количества объектов, меняющиеся кадры, ошибок 0, внешних HTTP запросов 0; пять фиксированных портретных кадров при одинаковой фазе: ни одного пикселя с отклонением канала >4/255, четыре сцены совпали побайтно по пикселям, фигура mean absolute channel error 0.00001. Сравнение не доказывает паритет на всех кадрах и устройствах. Физический iPhone не проверен, требуется DecompressionStream. Художественный прогресс: 8 candidates, 21 todo, 0 accepted/29. OSS V=15/64. Миграция 2/5.

2026-12-11 — M03/M04 implemented: dedicated WebGL2 renderer (indexed meshes, instancing, point and line rendering, shader cache, uniforms, transparent sorting, render targets, reflection and full-screen ASCII). Three.js WebGLRenderer is no longer shipped; only used r160 geometry/math/material/scene classes bundled from source. Original scene and animation code unchanged. This is a project-specific implementation of Atlas/Lithium design principles, not direct import of their complete engines. Fixed-frame Chromium comparison: tree/pyramid/sphere pixel-identical in both orientations; figure channel mean abs error 0.00689 portrait, 0.01081 landscape, at most 0.07443% pixels differ by >4/255; cocoon mean error <=0.00075. Five scenes started offline, animation frames changed, no external HTTP/JS/GL errors. Current HTML 101977 bytes; M05 remains open (real phone FPS, complete loop, recovery and exhaustive parity). Technical migration 4/5, artistic 8 candidates/29, accepted 0, OSS 15/64. Old release v006 is retained as fallback; do not count compression as artistic progress. Next M05 then B01 skeletal animation.

## Дополнение v0.3.0 — отдельный художественный скилл и расширенный реестр

Отдельный пакет ../dark-ink-surrealism закрепляет именно стиль текущего HTML Native v007, независимо от 64-компонентного конвейера. Не считать его установленным плагином ChatGPT: это самостоятельный пакет скилла в репозитории, с точным reference.html, исполняемым сборщиком и исходниками. Расширение art-plan.json: 9 ранее отсутствовавших самостоятельных объектов X01–X09; прежние 29 атомов сохранены, новый итог 38. X01 — глаз Watcher, preliminary candidate, 6 сцен; 9 candidates, 29 todo, 0 accepted /38. Чернильный сгусток X09 отличается от кокона A07 и от общей симуляции C01. Технический реестр 15/64 и миграция 4/5 не изменены. Следующий по зависимости и порядку art-plan — B01. Не считать саму новую документацию художественным атомом.

2026-12-11 — B01 candidate: hierarchical ten-joint upper-body rig, original eight-second gesture, GPU skinning for robe/hood/arms/hands, exact mesh-part root binding for existing fibers and ribbons, unchanged original geometry. Fixed camera pose comparison confirms local animation; six scenes retained. Resize handled atomically in the render callback, portrait framing corrected. Full-body locomotion not implemented (no separate legs in source), cloth collisions and artistic acceptance pending. Art 10 candidates /38, 28 todo, 0 accepted. OSS 15/64; migration 4/5 unchanged. Next B02 cloth collision. Both style package and project demo synchronized, downloadable v009.

2026-12-11 — B02 in_progress: original 135 ribbons now simulated using fixed-step PBD/Verlet, 2970 coarse nodes, 9315 constraints, 8370 rendered vertices, 80 mesh-derived moving collision proxies, pinned roots and shared wind targets. Spatial grid, limited catch-up budget, fine vertex collision projection; all six scenes preserved. Sampled proxy intersections removed, but excessive local strain remains, exact triangle contacts and self collision not verified. Main robe/panels unchanged. Art: 10 candidates, 1 in_progress, 27 todo, 0 accepted/38. OSS 15/64; migration 4/5. Do not mark B02 completed. Next finish B02 strain/contact and long cloth panels. Downloadable v010.
