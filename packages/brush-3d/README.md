# Brush 3D — 3D-кисть

Пакет v1.1.0: рисование и лепка 3D-моделей кистями в браузере, пальцем на телефоне и мышью на ПК. Идея как у Teya Conceptor (Polybrush) и SculptForge; код свой (SculptForge под GPL-3 не копировался).

- [Скилл](skills/brush-3d/SKILL.md)
- [Демо](skills/brush-3d/assets/demo/index.html): 6 кистей-кривых, 7 китбэш-кистей, 5 кистей лепки, 4 штампа, симметрия, части модели, склейка, облегчение, .glb
- [Герой из эскиза](skills/brush-3d/assets/hero/index.html): лист видов персонажа → анимированный 3D-герой (пластины брони, шипы по контуру, когти, рваный плащ, 36 костей, дыхание, ходьба, удар когтями, рёв), свой эскиз одной кнопкой
- Боты героя: [телефон и ПК](skills/brush-3d/scripts/bot-geroy.mjs), [свой лист и взмахи](skills/brush-3d/scripts/geroy-zagruzka.mjs), [WebKit](skills/brush-3d/scripts/bot-geroy-webkit.mjs)
- Боты: [кисти на телефоне и ПК](skills/brush-3d/scripts/bot-kisti.mjs), [WebKit](skills/brush-3d/scripts/bot-webkit.mjs), [замер кадра](skills/brush-3d/scripts/zamer-kadra.mjs)

Открытый код: three.js 0.187 (MIT), three-mesh-bvh 0.9.18 (MIT), manifold-3d 3.5.5 (Apache-2.0), meshoptimizer 1.3 (MIT).

## Проверено 28.12.2026

Доктор game-repair-boost — ИТОГ: PASS (телефон 390×844, 4 формы экрана, 90 с на утечки, отобранная видеокарта). Бот кистей — 0 ошибок на телефоне и ПК. WebKit (WebKitGTK 2.52) — 0 ошибок, занятые глобалы t P g W H, картинка вернулась после потери видеокарты. Не проверено: настоящие iPhone и Android.
