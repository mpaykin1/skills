# SC-INPUT-001 • Sunken City: отмена касания и потеря захвата

**Исправлено:** игровая сборка Sunken City 1.0.1 опубликована в Playgama Sandbox 2 декабря 2026. Затронут только `index.html`. Это не новая глава.

В 1.0.0 событие `pointercancel` шло через общий обработчик завершения и могло считаться коротким тапом: открывалась карточка объекта. При `lostpointercapture` джойстик оставался в активном состоянии. В 1.0.1 нормальное завершение и отмена разделены: только обычный `pointerup` может выбрать объект, а потеря захвата сбрасывает активный джойстик. Проверять владельца по `pointerId`; второй палец не должен завершать чужой жест. Сбрасывать флаги, вектор и визуальное состояние, а не только картинку. Очистку делать идемпотентной.

## Проверка
- Старый и новый HTML: через Chromium/CDP реальное касание перед потерей захвата двигает лодку. После потери захвата индикатор старого остаётся активным (opacity=1), нового сбрасывается (opacity=0). Старый открывает карточку после отмены, новый нет; нормальный тап нового по-прежнему её открывает.
- Chrome/Chromium: старт, сонар, клавиатура, переключение режимов в 844×390 до/после и 390×844 после. Linux WebKit 390×844: тот же smoke после. Не заявлять нативную проверку на iPhone или полный сбор 30 реликвий. На потере захвата измерять также управляющий вектор/прогресс при переносе правила в другие проекты.
- Архивы SHA-256: 1.0.0 `1eeb43a55e59fbd9871337b03c96111814664525f986a70a862f3f89c9eb31bd`; 1.0.1 `b8b94d027409557c54d68b76a61ffa15f589f7c4e33b27114bca2a9a3b9a61ef`. Публичная игра: https://playgama.ai/play/eqsbigfdf7gxsw .

## Запуск примера
`node --test ../scripts/pointer-lifecycle.test.cjs` из папки references. Точное доказательство из игры: в личной META ASSETS, проект sunken-city, случай SC-INPUT-001. Код ниже по дереву скилла является примером, а не универсальным патчем.

## TW-INPUT-001 — раздельный захват джойстика и камеры
Перенос SC-INPUT-001 на игры, где canvas обслуживает два независимых жеста. Twilight Isle Classic и Twilight Isles: до исправления системная потеря захвата оставляла джойстик включённым и герой продолжал идти. Добавь отдельную обработку `lostpointercapture`; сбрасывай только удерживаемый этим `pointerId` жест. При потере камеры очисти накопленную инерцию прерванного жеста, но не трогай джойстик. Обычный `pointerup` оставь без изменений. Повтор события после отпускания не должен иметь эффекта.
В реальном Chromium touch/CDP подтвердить `gotpointercapture` обоих пальцев; прервать камеру, не отпуская джойстик; затем прервать джойстик, подтвердить скрытие индикатора и падение фактической скорости до покоя; перепроверить повторный жест, отмену и нормальное отпускание. Учитывай порог движения браузера: изменение координат после release должно действительно доставить событие. Тест проверяемого маршрута: `node scripts/twilight-pointer-regression.cjs /path/index.html` из корня скилла; это точечная проверка известного обработчика, не замена браузерной. Исходники, архивы и регрессии: личная META ASSETS, проекты twilight-isle-classic и twilight-isles.


### AIF-INPUT-001 (Archer in the Fog)
Two native touches: secondary motion must not hijack a continuous aim and secondary release must not interrupt the owner. See [case and replay](AIF-INPUT-001.md).


### BC-INPUT-001 (Broken City)
A runner may commit swipe gameplay only on normal pointerup. Native cancellation and capture loss are cleanup, never an action. Repro: [case](BC-INPUT-001.md).


### EV-INPUT-001 (Endless Valleys)
When a Map holds active pointer state, assert both deletion of the lost ID (no continued movement) and visible stick reset. Exercise cancel vs success on an action swipe in real browser input; see [case and replay](EV-INPUT-001.md).


### RR-INPUT-001 (Rainbow Rush)
Reject reassignment of the single steering pointer while held. Verify secondary touch/release, actual capture loss, and then a new real gesture in the opposite direction. [Case and replay](RR-INPUT-001.md).


### KOA-INPUT-001 (King of Ash)
The scope of cancellation is the entire composite gesture, while pointer removal remains per ID. Prevent stuck hold and prevent the survivor from committing a partially cancelled gesture. [Case and replay](KOA-INPUT-001.md).


### FA-INPUT-001 (Foggy Awakening)
For Touch Events, check the pointer owner in changedTouches on both touchend and touchcancel. Do not wait for an up that the browser will never deliver. [Case and replay](FA-INPUT-001.md).


### Direct steering input ownership (AG-INPUT-001)
Second touch may not move the target. Releasing the second finger leaves the primary contact active. Cancellation/lost capture of the owner clears the gesture, but mouse hover still works without an owning touch. Observe both pointer IDs through real browser events.


### UAA-INPUT-001: capture loss in a movement/camera pair
Force capture loss after a real touch starts movement, then send the next touch move. The stick must hide and its axes must clear without a normal release; for camera loss do not apply swipe inertia. Test in both viewport orientations.
