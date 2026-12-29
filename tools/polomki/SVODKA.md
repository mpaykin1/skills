# Поломки проверок

Собирает `tools/polomki.py`, руками не править. В журнале 344 поломок, из них 81 потом позеленели.

| Вид | Раз | Позеленело | Последний раз | Причина | Лечение | Бот |
|---|---|---|---|---|---|---|
| net-sha256 | 175 | 0 | [2026-12-29](https://github.com/mpaykin1/skills/actions/runs/52519253419/job/162484222017) | файл выложен текстом .b64 без паспорта .sha256; ветки, выросшие из этой, краснеют все | положить рядом .sha256 оригинала в первой ветке, где файл появился, и влить её в дочерние. Хеш берёт автор с исходного файла. Из самой .b64 его можно считать только там, где целость видна иначе: .gz (своя контрольная сумма) | предложить |
| test-ne-soshelsya | 37 | 17 | [2026-12-16](https://github.com/mpaykin1/skills/actions/runs/49764568887/job/153307639438) | настоящая ошибка в коде или тесте | читать лог, повторить у себя, чинить причину | нет |
| robot-doski | 18 | 18 | [2026-12-27](https://github.com/mpaykin1/skills/actions/runs/52048809224/job/160934701028) | два запуска пишут в main одновременно; при повторе у git не было имени автора | имя автора задаётся до повтора; при столкновении доска пересчитывается от свежей main, а не склеивается | нет |
| net-fayla | 17 | 3 | [2026-12-16](https://github.com/mpaykin1/skills/actions/runs/49802322325/job/153437459696) | код или SKILL.md называет файл, которого нет в пакете | выложить настоящий файл или убрать ссылку; пустышку не класть | нет |
| blender-bez-kartinki | 14 | 0 | [2026-12-12](https://github.com/mpaykin1/skills/actions/runs/49025595191/job/150797263608) | Blender отработал, но картинку не записал | смотреть лог самого Blender: драйвер, движок рендера, путь | нет |
| net-bibliotek-linux | 14 | 0 | [2026-12-12](https://github.com/mpaykin1/skills/actions/runs/49025595246/job/150797263557) | программе не хватает системных библиотек | доставить пакеты apt в workflow | предложить |
| playwright-ubuntu | 13 | 7 | [2026-12-28](https://github.com/mpaykin1/skills/actions/runs/52303306533/job/161755299373) | ubuntu-latest обновилась, старый Playwright её не знает | runs-on: ubuntu-24.04 или свежая версия Playwright | предложить |
| ascii-kartinka | 11 | 11 | [2026-12-23](https://github.com/mpaykin1/skills/actions/runs/51421976840/job/158892756432) | ASCII-версия не прошла проверку картинки или не вернула цвет | чинить игру или готовность кадра в проверке по снимкам | нет |
| ne-razobrano | 8 | 4 | [2026-12-03](https://github.com/mpaykin1/skills/actions/runs/47057929779/job/144085885503) | разобрать | — | нет |
| dlinnoe-opisanie | 8 | 8 | [2026-12-14](https://github.com/mpaykin1/skills/actions/runs/49213068719/job/151397071003) | описание скила длиннее 1024 знаков | сократить description, смысл сохранить | предложить |
| zamok-fayla | 7 | 5 | [2026-12-29](https://github.com/mpaykin1/skills/actions/runs/52465187312/job/162303351744) | это не поломка: файл уже правит более ранний открытый PR | дождаться его, влить main, проверить снова. Замок не обходить | нет |
| narochno-zakryto | 4 | 0 | [2026-12-03](https://github.com/mpaykin1/skills/actions/runs/47059622697/job/144091549465) | это не поломка: проверка нарочно красная, пока работа не закончена | закончить работу; проверку не ослаблять | нет |
| raznye-kopii | 4 | 1 | [2026-12-12](https://github.com/mpaykin1/skills/actions/runs/49020860077/job/150781904453) | одна часть лежит в пакетах разными версиями | взять общую версию из shared/ | нет |
| set-otkazala | 3 | 2 | [2026-12-04](https://github.com/mpaykin1/skills/actions/runs/47285368136/job/144883322804) | чужой сервер отказал или локальный не поднялся | один повтор; если снова — токен GitHub или другой источник | предложить |
| action-ne-nayden | 3 | 3 | [2026-12-01](https://github.com/mpaykin1/skills/actions/runs/46587953532/job/142438369392) | в workflow неверный или обрезанный SHA действия | поставить существующий SHA и проверить его через gh api | предложить |
| nechego-menyat | 3 | 0 | [2026-12-28](https://github.com/mpaykin1/skills/actions/runs/52309308789/job/161775579196) | кандидат не лучше прежнего либо исходник изменился | сверить исходник; порог не снижать | нет |
| pohozhe-na-sekret | 2 | 0 | [2026-12-26](https://github.com/mpaykin1/skills/actions/runs/51941041510/job/160591435881) | в файле строка, похожая на ключ | настоящий ключ отозвать; учебный собирать из частей | нет |
| s2-schetchik | 1 | 0 | [2026-12-03](https://github.com/mpaykin1/skills/actions/runs/47046346782/job/144046953107) | число файлов в каталоге не совпало с пакетом | python3 tools/fix_catalog.py | да |
| net-modulya-python | 1 | 1 | [2026-12-28](https://github.com/mpaykin1/skills/actions/runs/52303036950/job/161754373565) | в новой версии Python или setuptools нет нужного модуля | закрепить версию или доустановить модуль в workflow | предложить |
| igra-iz-interneta | 1 | 1 | [2026-12-29](https://github.com/mpaykin1/skills/actions/runs/52507918572/job/162446018643) | игра тянет библиотеку с чужого сайта | вложить библиотеку в файл: sobrat.mjs --vnutr | предложить |

## Ещё не разобрано

- 2× Nexus RenderDoc CLI bootstrap → Install native bindings and pinned CLI: `Installing collected packages: cli-anything-renderdoc`
- 1× Nexus Spector WebGL bootstrap → Capture actual WebGL fixture: `triggerUncaughtException(`
- 1× Nexus independent runner pilot → Check actual catalog and execute Nexus skill script: `subprocess.CalledProcessError: Command '['python3', '/home/runner/work/skills/skills/packages/skill-synergy-manager/scripts/nexus_automation_audit.py'`
- 1× Telegram Progress OSS bootstrap → Execute real Mini App browser path: `{"repo":"mpaykin1/meta6-lab","pr":454,"sha":"9ff26c9ac97a68124d77ab999b5a059fc49ae2e9","engine":"playwright","scope":"local browser, no Telegram devic`
- 1× Z24 independent browser audit → Run node mutations.mjs: `BASE FAIL [[]]`
- 1× Real ASCII daily gated rebuild → Discover and gate additional game adapters: `Error: Cannot find module '/home/runner/work/skills/skills/meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/daily-adapters.mjs'`
- 1× Real ASCII T11 candidate (no publish) → Actual game candidate gates: `if(errors.length||external.length||after.mode!=='replace'||original.mode!=='original'||after.unsupported.length||after.scroll.some(Boolean)||after.rec`
