# Исполняемые задания для Дота и исполнителей · v1.0.0

Каждый блок передаётся целиком. Выполнять по одному ID. Дот или текущий владелец A02-REF-ARCH координирует интеграцию с arts и HQ. При совпадении с активной областью продолжайте под существующим claim или остановитесь до его передачи. Отдельный агент, готовый промпт и статус задачи не свидетельствуют о выполнении.

**Общий запуск.** Репозиторий `mpaykin1/skills`. Каноническая доска: ветка `meta/astra-horror-workboard`, файл `meta-afterlight-horror-fx/profiles/astra-horror/workboard/task-board.json`. Обнови её чтение до действий. Read-only baseline R3 — коммит `151963c155accf63e8ff9c6e1d1e88f6b26ee8ce`. Изолированный рабочий кандидат получает файлы через новые пути ниже. Входной runtime брать с этого коммита, каждый следующий патч и его источник записываются в evidence. Весь allowlist трактуется буквально. Исходники вне него доступны только на чтение. Все примеры параметров — начальные значения, сверяй с контрактом и фиксируй изменения до сравнения. Используй существующие QA и сборщик, предоставь команды и результаты для воспроизведения. Исходные кадры владельца и закрытые ассеты храни в разрешённом приватном хранилище.

**Контроль.** Запускать фактический standalone в Chromium/доступной матрице offline, отмечать эмуляцию и реальное устройство отдельно. Передавай отчёт и точные хэши. Не обновляй статус родительской задачи исходя из собственной декларации. Если нужный файл, лицензия, среда или claim недоступны, укажи BLOCKED с точной причиной. В случае несовпадения формы, materials или поведения укажи NEEDS_REWORK с минимальным репро.

## A02-STD-00 · Нативная база и заморозка сравнения

**Скопируй этот блок как задание.** Выполни только A02-STD-00 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — сверка действующего claim и получение точных входов.

**Стандарт:** SCENE-03-REFERENCE-ANALYSIS.md, QUALITY-GATES.md Q00/Q01.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/A02-Flooded-City-R3.html`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/frozen-art-contract-public.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-proof-r3.cjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/artifact-manifest-r3.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/qa/frame-contract.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-00/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Проверь SHA HTML по манифесту. Запусти штатный offline browser QA и сбрось игру, управление, время и экспозицию перед каждой парой. Сними hero в двух ориентациях и near/route/360. Зафиксируй в координатах кадра не менее трёх landmarks: арка, будка, часы, трамвай, линия рельсов, купол. К каждому привяжи objectId, bbox и допуск. Сверь с разрешённым исходным объектом владельца, зафиксируй отличие камеры. Частные оригиналы храни в доступной приватной библиотеке.

**Передай**

- Контракт кадра и replay с точными хэшами
- Снимки baseline и технический лог

**Завершение** Два повторных запуска рендерят те же ориентиры в допуске. viewport, физический CSS DPR, simulationTime, tone mapping и sha записаны. Отрицательный тест с другим crop или hash отклоняется.

**При сбое** Если приватный материал или runtime недоступен, пометь конкретную часть BLOCKED_EVIDENCE. Не рассчитывай псевдопроценты.

## A02-STD-01 · Каменная аркада и несущая кровля

**Скопируй этот блок как задание.** Выполни только A02-STD-01 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`.

**Стандарт:** ARCHITECTURE-STANDARDS.md GEO-00/GEO-01/GEO-02, QUALITY-GATES.md Q01.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/architecture-reference.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/surface-forge.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-native-proof-r3.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/arcade-roof.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-01/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Сохрани позиции доминант baseline. Раздели опоры, клинчатый интрадос, спандрель, откосы и углублённую камеру. Заведи общий параметрический граф опоры, фермы, фасонки и рваных панелей. Сохрани реальное отверстие и верхний просвет. Сколы группируй у стыков и намокания, не разрывай несущие примыкания произвольным шумом.

**Передай**

- Исходник генератора, при необходимости GLB master
- Граф связей, размеры и collider/hit proxy
- Clay hero, сечения, 4 ракурса

**Завершение** Два штатных прохода по маршруту и снимок разреза показывают стык в опорах. Тест на разрыв фермы, недостающий откос и перекрытый проход падает.

**При сбое** Снять сравнение wire/route. Оставить материал нейтральным до исправления формы.

## A02-STD-02 · Город на рельефе и глубина силуэта

**Скопируй этот блок как задание.** Выполни только A02-STD-02 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`.

**Стандарт:** ARCHITECTURE-STANDARDS.md GEO-03, LIGHTING-STANDARDS.md LGT-03.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/architecture-reference.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/frozen-art-contract-public.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/hill-city.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-02/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Обойди существующие пять террас и четыре фасадных семейства. Дополни необходимую ярусность сеткой проходов, явными отметками крыш, модулями окон и разным силуэтом торцов. Используй 3 и более исходных семейства, один доминантный купол, редкие окна по пригодным проёмам. Вычисли перекрытия и глубину по world Z/дистанции, оставь видимые зазоры между массами. Проверь условия draft без тумана.

**Передай**

- Генератор и seed manifest
- 3 нативных вида, глубина, карта фасадов

**Завершение** Силуэты и крыши выдерживают боковой ракурс и фиксированный hero. Плоский фасад, который разваливается при угловом осмотре, отклоняется.

**При сбое** Исправить крупные объёмы и разрывы; не увеличивать число окон или туман ради скрытия повторов.

## A02-STD-03 · Кузов, остекление и салон трамвая

**Скопируй этот блок как задание.** Выполни только A02-STD-03 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`.

**Стандарт:** ARCHITECTURE-STANDARDS.md GEO-04, MATERIALS-STANDARDS.md MAT-03/MAT-06, MODEL-ANIMATION-STANDARDS.md MOT-00/MOT-04.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-kit.source.js`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/prop-weathering.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/entry-tail.mjs`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/tram.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-03/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Расширь существующий master кузова: каркас, дуги крыши, дверные стойки, задний торец, интерьер, внутренние и внешние кромки окон. Разрушай панель локально по границам носителей и зоне удара. Сохрани объектный pivot, положение, осмотр, частичное погружение и постатейный материал. Документируй допустимое изменение наклона прежде чем применять.

**Передай**

- Оригинальный source и GLB HQ, валидатор GLB либо отчёт источника
- Осмотры 6 сторон и разрез двери

**Завершение** Просвет через открытые проёмы, нет плавающих рам, салон окклюдируется и виден из разрешённого угла, осмотр и возврат сохраняют идентичность. Фальшивое окно без толщины отклонить.

**При сбое** При недопуске сохранить текущий кузов в интеграции, передать карту дефектов и конкретный ракурс.

## A02-STD-04 · Литой часовой корпус и обломки

**Скопируй этот блок как задание.** Выполни только A02-STD-04 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`.

**Стандарт:** ARCHITECTURE-STANDARDS.md GEO-05, MATERIALS-STANDARDS.md MAT-04/MAT-05/MAT-06, MODEL-ANIMATION-STANDARDS.md MOT-01.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-kit.source.js`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/prop-weathering.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/right-pier-proof.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/clock.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-04/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Сохрани низкий наклон корпуса. Построй литой профиль, тыльный кожух и крепления. Выведи орнамент из собственного повторяемого профиля с вариацией. Лицо, разметка, трещины и отдельные фрагменты стекла на разных глубинах. Посади часы в минимум три читаемые точки контакта с обломками или задокументируй иную устойчивую опору.

**Передай**

- Исходник и GLB HQ
- 6 ракурсов, фронтальный и скользящий макрокадр, опоры

**Завершение** Патина в углублениях, исходный блеск по потертостям, видна тыльная сторона. Лучом измерить глубину стекла. Отвергнуть наклейку обода и висящие камни.

**При сбое** Локализовать потерю в рельефе, материале или опоре. Держать старый hash в доступном baseline.

## A02-STD-05 · Киоск, мебель и стеклянные рамы

**Скопируй этот блок как задание.** Выполни только A02-STD-05 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`.

**Стандарт:** ARCHITECTURE-STANDARDS.md GEO-06, MATERIALS-STANDARDS.md MAT-06/MAT-07/MAT-10, LIGHTING-STANDARDS.md LGT-01.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-kit.source.js`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/architecture-reference.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/preview-lightfix.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/kiosk.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-05/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Собери конструктивный каркас, нижние деревянные панели, тонкий утопленный переплёт, профиль фигурной крыши и отдельный стол с предметами. Поставь светильник на реальную опору и зафиксируй якоря для LGT. Сохрани центр, понятный силуэт и видимость интерьера из hero.

**Передай**

- Параметрический источник, GLB HQ
- Макро крыши, разрез рама/стекло, шесть видов

**Завершение** Пример без света подтверждает объём. Геометрическая толщина и контакт стекла, отсутствие конфликтов сортировки при осмотре. При выключенном свете локальный emissive/отражение не висят в воздухе.

**При сбое** Пересобрать толщину и узлы; при проблеме только света оставить геометрию и передать Q03 интегратору.

## A02-STD-06 · Кривые рельсы, контакт и растительность

**Скопируй этот блок как задание.** Выполни только A02-STD-06 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`.

**Стандарт:** ARCHITECTURE-STANDARDS.md GEO-07/GEO-08, MATERIALS-STANDARDS.md MAT-08, WATER-REFLECTION-STANDARDS.md WTR-04.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/architecture-reference.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/surface-forge.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/proof-reference.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/track-shore.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-06/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Построй две смещённые от общей сплайновой оси полосы закрытого Т-профиля, связывая шаг шпал и кривизну одной метрикой аркдлины. Бетон и ржавый крепёж привяжи к контакту с дном. Опиши эпизоды погружения и слежавшийся мусор по склону и линии воды. Корни и крепления лиан якорить к стене.

**Передай**

- Код профилирования, source/mesh, контактная карта
- Снимок до/после у воды и clip прохода

**Завершение** Следовать реальной колее в нескольких сечениях и проверить wet contacts на движении. Отклонить полосы на поверхности воды, плавающий мусор и видимые пересечения при ходьбе.

**При сбое** Держать структуру и route. Отдельно диагностировать неверную высоту дна и продукт reflection.

## A02-STD-07 · Девять макрофлагов и рецепты материалов

**Скопируй этот блок как задание.** Выполни только A02-STD-07 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`, `A02-STD-01`, `A02-STD-02`, `A02-STD-03`, `A02-STD-04`, `A02-STD-05`, `A02-STD-06`.

**Стандарт:** MATERIALS-STANDARDS.md MAT-01…MAT-10, QUALITY-GATES.md Q02.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/material-detail-v2.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/weathered-materials.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/prop-weathering.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-review-r3-receipt.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/materials/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-07/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Прочитай точный список флагов из R3. Один change set на класс: medium feature mask, micro normal/roughness и геометрический контакт. Используй weatherRest только там, где реально определён. Укажи albedo в sRGB и data maps linear. Сохрани world anchoring при inspect. На каждый флаг отдельный native macro при neutral и source ON.

**Передай**

- Код рецептов и артифакты источника/карт
- Таблица флаг→объект→кадр→отрицательный тест
- Контрольные сухо/мокро и neutral/scene пары

**Завершение** При отключении material слоя связанное отличие исчезает. Никакого сплошного шума поверх всех материалов. Все прежние material needs-rework flags проверены по отдельности.

**При сбое** Оставить проблемный флаг открытым. Не скрывать материал постобработкой или изменением камеры.

## A02-STD-08 · Мотивированный свет, дождь и туман

**Скопируй этот блок как задание.** Выполни только A02-STD-08 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`, `A02-STD-01`, `A02-STD-02`, `A02-STD-03`, `A02-STD-04`, `A02-STD-05`.

**Стандарт:** LIGHTING-STANDARDS.md LGT-01…LGT-04, QUALITY-GATES.md Q03/Q04.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/entry-tail.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/preview-lightfix.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/pixel-proof-r3.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/frozen-art-contract-public.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/light-atmosphere.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-08/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Разведи moon sky, kiosk, cold-arch и cold-tram в именованные источники. Фиксированная экспозиция из Q00. Приёмники, shadow и отражение каждого источника внеси в независимую маску заранее. Используй глубинный туман и мировой дождь. При обновлении корпуса source остаётся на конструктивном якоре.

**Передай**

- Конфиг и код света/погоды
- Native ON/OFF/ON парный отчёт по каждой зоне
- Проверка V2/искусственный перенос по вертикали

**Завершение** Детерминированное восстановление рисунка, реальный локальный вклад вне прямого объекта, ограничения утечки обоснованы на масках до теста. Искусственный broad fill и сдвиг локальной лампы обнаруживаются.

**При сбое** По одному источнику исправить позицию, преграду и акцент, не поднимать глобальный fill или exposure.

## A02-STD-09 · Вода, отражение, контакт и фазы

**Скопируй этот блок как задание.** Выполни только A02-STD-09 в новом изолированном кандидате. Родитель на общей доске — `A02-REF-ARCH`. Зависимости — `A02-STD-00`, `A02-STD-06`, `A02-STD-08`.

**Стандарт:** WATER-REFLECTION-STANDARDS.md WTR-01…WTR-05, QUALITY-GATES.md Q03/Q05.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/architecture-reference.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/entry-tail.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-native-proof-r3.json`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/modules/water.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-09/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Отдельно измерь глубину, поправь world plane и включи planar reflection с правильным clipping, Fresnel и нормальными. Рябь даёт два неравных масштаба, события от дождя и рядом с опорами. Внутренний цвет ослабляется по глубине. Фиксируй водяной слой и источник синхронно с Reflector state, без рекурсивных отражений.

**Передай**

- Исходник воды и оптическая карта
- Пары отражение ON/OFF и 3 фазы в двух ориентациях
- Нативный clip и p95 затрат pass

**Завершение** В отражении нет стеклянного дубля и неправильной стороны скалы/аркады. Тепло пропадает в связанной зоне при отключении лампы, береговой контакт и погружение сохраняются.

**При сбое** Отключить только виновный эффект в QA, локализовать маску, оптику или глубину; интегрировать лишь после связанного ретеста.

## A02-STD-10 · Нативная интеграция и контроль движения

**Скопируй этот блок как задание.** Выполни только A02-STD-10 в новом изолированном кандидате. Родитель на общей доске — `A02-HQ`. Зависимости — `A02-STD-07`, `A02-STD-08`, `A02-STD-09`.

**Стандарт:** MODEL-ANIMATION-STANDARDS.md MOT-00…MOT-04, QUALITY-GATES.md Q04/Q05/Q06.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/build.py`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/entry-head.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/entry-tail.mjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/verify-reference.cjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-proof-r3.cjs`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/integration/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/qa/integration/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/build/hq/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-10/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Собери один runtime на builder, подключи одобренные isolated modules. Сохрани stableId, hit meshes, camera/controller и callbacks. Время из одного clock. Сравни штатный sweep, шесть осмотров и исходное восстановление, offsets у границ воды и geometry. Через программную паузу проверь фактические состояния анимации. Запиши ошибки WebGL/logs и сетевые запросы.

**Передай**

- Воспроизводимая сборка, source map материалов
- Неизменяемый HQ HTML, SHA-256
- Нативные кадры/видео и протокол regressions

**Завершение** Q00–Q06 полный, три фазы и клип в обеих ориентациях, качественный диагноз закрывает флаги или держит candidate in review.

**При сбое** Если интеграция нарушила модуль, вернуть последнюю хорошую версию и зарегистрировать один минимальный репро на конфликт.

## A02-STD-11 · Atlas Lithium и сопоставимый компакт

**Скопируй этот блок как задание.** Выполни только A02-STD-11 в новом изолированном кандидате. Родитель на общей доске — `A02-ATLAS`. Зависимости — `A02-STD-10`.

**Стандарт:** ATLAS-LITHIUM-STANDARDS.md ATL-01…ATL-05, QUALITY-GATES.md Q07/Q08.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/build.py`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/batch-touch.cjs`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/batch-touch-proof.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/LICENSE-Three.txt`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/atlas/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/build/compact/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/qa/atlas/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-11/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** Проверь фактическую приёмку HQ на доске и доступность его хэша. Выполняй шаги ATL-02 по одному. Начни с dedup, instancing и Culling; затем карты/LOD; подтверждай эквивалентность UUID/proxies после батча. Храни счётчики до/после, пары из same replay и запрещай расширение бюджета незаметно.

**Передай**

- Compact HTML, самостоятельный HQ из задачи 10
- Stage ledger, pixel/ROI diff, видео переходов, size/timing/license receipts

**Завершение** Повторить Q05/Q07/Q08. Обратимый регресс: удалить тонкий профиль/отражение в контрольной копии, убедиться, что проверка ловит визуальный дефект.

**При сбое** Откатить конкретный шаг. Публиковать лучшую прошедшую пару и открытые замечания, даже если target size не достигнут.

## A02-STD-12 · Сверка артефактов и решение владельца

**Скопируй этот блок как задание.** Выполни только A02-STD-12 в новом изолированном кандидате. Родитель на общей доске — `A02-HQ`. Зависимости — `A02-STD-10`, `A02-STD-11`.

**Стандарт:** QUALITY-GATES.md Q07/Q08/Q09, MASTER-ARCHITECTURE.md.

**Входные файлы**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/artifact-manifest-r3.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/art-review-r3-receipt.json`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/r3-qa.py`

**Разрешённые выходные пути**

- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/qa/release/**`
- `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-next/evidence/A02-STD-12/**`

**Сохрани** `meta-afterlight-horror-fx/profiles/astra-horror/drowned-city-reference-round3/`, ветки main и workboard, R2, обе R3, Бездну и обе Башни. Действующие модули и другие output paths меняет только их назначенный автор.

**Реализуй** На другой рабочей ветке перепроверь hash базовых и финальных HQ/compact пакета. Повтори standalone offline cold start, portrait/landscape и обязательный inspect/route. Запусти owner validator V2 schema 2 и каталог #363 check_reference_standards.py на неизменённых доказательствах по всем 85 требованиям A02. Разложи результаты по устройствам и подготовь точную карточку решения для владельца.

**Передай**

- Manifest с hashes, лицензиями и чеклистом
- Снимки фактического HTML, review receipt ожидает подтверждения

**Завершение** Есть отдельные evidence для технических тестов, устройства и решения owner по конкретному hash. Только явное принятое решение переводит в OWNER_ACCEPTED_SCOPED.

**При сбое** Не менять статусы владельца автоматически. При технической блокировке записать какой gate, файл, запуск и hash мешают.
