# Постоянные подключения и открытая QA-диагностика

## Подключения
- Перед новой проверкой использовать доступный подключённый Playgama Developer Console, read-only list_applications. При отсутствии встроенного приложения не требовать новые credentials автоматически.
- Gamealia: официальный CLI/MCP устанавливается по https://gamealia.app/docs/cli; запуск `gamealia whoami` и read-only MCP tools/list. Сохранить Gamealia файлы и авторизацию в пользовательском конфиге, не в /tmp, не в репозитории.
- QAping: официальный `qaping setup codex` с пользовательским подтверждением один раз; `qaping whoami` и MCP tools/list. Не запускать платные раунды, upload или модерацию без разрешения. Не заменять официальный сервис.
- Если системный ~/.codex/config.toml защищён, не обходить защиту. На доступном диске допустимо создать отдельный профиль Codex (CODEX_HOME), настроить официальный MCP снаружи защищённого профиля. Этот профиль нужно явно выбрать; в новой облачной машине его наличие проверять, не обещать вечную авторизацию. При переносе в другой профиль использовать официальную авторизацию, не копировать токены в скилл.
- Подключения проверяются утилитой scripts/oss/check-connections.py --config <local-config.toml>; выводится только состояние. Встроенный Playgama проверять read-only list_applications.

## Локальные проверки
Из scripts/oss: `npm ci`, Python 3.11+ и `pip install playwright`; `playwright install chromium`. Для установленного Chromium задать --chromium или CHROME_PATH. Не встраивать диагностические пакеты в продакшн-сборку.
- `python browser-audit.py /path/index.html --start '#play'`: axe-core 4.14.1 (desktop/mobile, launch/gameplay DOM) и WebGL Lint 1.11.4 (desktop WebGL, warnings and exceptions). Axe не оценивает всё содержимое Canvas; ошибки доступности обязательны к проверке. WebGL Lint инструментирует API и может ломать совместимость. При исключении тестового инструмента воспроизвести без него, не объявлять игровой дефект автоматически.
- `python lint-selfcheck.py`: настоящий WebGL2 synthetic fixture, корректный clear, отлов invalid enum. Не заменяет тест игры.
- `python spector-probe.py /path/index.html --start '#play'`: Spector.js 0.9.33 захватывает настоящий кадр независимой временной HTML-копии. Предполагает автономный HTML с canvas и игровым script после body; при иной структуре адаптировать копию. Число draw calls не является самостоятельным качественным вердиктом.
- Lighthouse CI 0.18.0: локально serve-game (127.0.0.1), `npx lhci collect --url=http://127.0.0.1:8766/ --numberOfRuns=3 --settings.chromeFlags="--no-sandbox --disable-dev-shm-usage"`. Для исходного прогона 1 запуск. Сравнивать медиану только на одинаковом окружении; загрузка не равна игровому FPS.
- `node replay-core.cjs`: официальный QAping Replay 0.1.0, MIT: проверка формата контроллера, детерминизма, планировщика, освобождения кнопок и отрицательного сценария. Для полного реального replay использовать Windows и руководство https://qaping.dev/docs/replay, с одинаковым стартовым сохранением; npm версия 0.1.0 отличается от актуального исходника. Не считать результат независимым playtest.
- Playwright сравнение R3/R4 и Gamealia локальный автотест остаются обязательными из PLATFORM-QA-LAB.md.

