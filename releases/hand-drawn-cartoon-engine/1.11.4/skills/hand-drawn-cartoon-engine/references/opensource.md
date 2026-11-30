# Матрица зависимостей (кандидаты, не bundled)
| Компонент | Upstream | Роль |
|---|---|---|
| Rapier 2D | https://github.com/dimforge/rapier | @dimforge/rapier2d-compat; тела, joints, контакты, CCD |
| Blender | https://github.com/blender/blender | офлайн Grease Pencil, rig, IK, эталонные позы |
| OpenToonz | https://github.com/opentoonz/opentoonz | полные авторские кадры, экспорт RGBA |
| Krita | https://krita.org/ | кисти, фоны, оригинальные cels |
| Paper.js | https://github.com/paperjs/paper.js | контуры, кривые, экспорт SVG |
| PixiJS | https://github.com/pixijs/pixijs | 2D runtime, атласы, batching |
| Three.js | https://github.com/mrdoob/three.js | альтернативный 2.5D runtime, GLSL |
| MMPose | https://github.com/open-mmlab/mmpose | офлайн разметка реального видео человека, не гарантирует точность для stickman |
| FFmpeg | https://ffmpeg.org/ | офлайн кодирование, проверить выбранную конфигурацию и лицензию |
| OpenCV | https://github.com/opencv/opencv | оптический поток только для диагностики, не деформация персонажа |

Порядок: 1. Rapier и аналитический IK; 2. выбранный рендерер; 3. Paper.js или OpenToonz и Krita по типу исходника; 4. Blender при сложных позах; 5. анализ и оптимизация. Зафиксировать реальные версии и лицензии при установке. Не включать офлайн инструменты в браузерный bundle. Общий контракт: pose (local joints, seconds, contacts), body transform (world/local), event (id, time, type), artist-approved atlas (frame duration, pivot, alpha). Не смешивать системы координат и владельцев физики. MMPose только для реального видео с пригодной моделью; для схематического рисунка использовать ручные ключевые точки.

Rapier 2D 0.19.3: адаптер добавлен, runtime BLOCKED_RUNTIME (см. CODEX.md). API: https://rapier.rs/docs/user_guides/javascript/joints/ ; https://rapier.rs/javascript2d/classes/RevoluteImpulseJoint.html. Следующий рендерер использует snapshot, не заменяет физику; Blender и OpenToonz работают офлайн, не увеличивают runtime bundle.

PixiJS 8.17.1: pinned `pixi.js`, MIT (подлежит локальной проверке лицензии). `scripts/pixi2d.mjs`: слои, утвержденные текстуры, выбор полных кадров, преобразование координат и единый bridge. Runtime BLOCKED_RUNTIME; см. PIXI-01 в CODEX.md. Следующий OSS — Paper.js как авторинг/экспорт, не дублирующий PixiJS.

Paper.js 0.12.19: `scripts/paper2d.mjs`, MIT (подлежит локальной проверке); подготовка утвержденных Bézier-путей, SVG/canvas, передача в PixiJS с тем же pivot. Никакого параллельного ticker и автоматических коллайдеров из обводки. Runtime BLOCKED_RUNTIME, см. PAPER-01. API: https://paperjs.org/reference/paperscope/ ; https://paperjs.org/reference/path/.

OpenToonz: https://github.com/opentoonz/opentoonz ; https://opentoonz.readthedocs.io/en/latest/rendering_the_animation.html . Offline bridge `opentoonz_bridge.py` + Pixi cel loader `opentoonz_cels.mjs`; preserves full RGBA cels, timing, pivots, labels. Native tcomposer not installed; version/license pending verification, TOONZ-01. Pillow offline dependency only.

Blender Grease Pencil + IK: https://www.blender.org/ ; https://docs.blender.org/manual/en/4.5/animation/constraints/tracking/ik_solver.html ; https://docs.blender.org/api/current/bpy_extras.object_utils.html . Offline adapter `blender_bridge.py` + `blender_gp_export.py`, common RGBA cel contract. Blender >=4.5 required; actual version and license verification pending (BLENDER-01).

Krita: https://krita.org/ ; https://docs.krita.org/en/reference_manual/render_animation.html . Offline `scripts/krita_bridge.py` reuses OpenToonz RGBA pack and Pixi cel loader, preserves KRA plus exact original PNG levels in offline provenance. Native app/version/license and source pending (KRITA-01). Pillow only offline. Next: MMPose for reference pose extraction, not for automatic stickman deformation.

MMPose 1.x / RTMPose COCO17: https://github.com/open-mmlab/mmpose ; https://mmpose.readthedocs.io/en/latest/user_guides/inference.html . `scripts/mmpose_bridge.py` — offline single-person reference candidates, confidence, torso-local axes and explicit body-angle calibration. MMPose/MMCV/MMEngine and trusted weights not installed; MMPOSE-01. PyTorch/OpenCV present, compatibility pending. No inference on drawn stickmen, no 3D/contact claims, no runtime bundle. Next FFmpeg.

FFmpeg: https://ffmpeg.org/ ; https://ffmpeg.org/ffmpeg-codecs.html . Native FFmpeg 7.1.5-0+deb13u1 available at integration time, actual encoder/decoder executed. `scripts/ffmpeg_bridge.py` uses PNG lossless compression, immutable originals and common clip.json; Pillow offline validation. Installed build enables GPL; do not redistribute binary without license review. Browser runtime unchanged. Real art/browser verification pending (FFMPEG-01).

OpenCV: https://github.com/opencv/opencv ; https://docs.opencv.org/4.x/dc/d6b/group__video__track.html . Native cv2 4.13.0 and NumPy 2.3.5 actually executed in integration environment. `scripts/opencv_motion.py` diagnostics-only forward/backward Farneback, alpha-aware motion and actual timeline; independent native RGBA comparison of FFmpeg optimized output. Offline, no browser dependency, no generated poses. Production verification pending (OPENCV-01); do not equate diagnostics with anatomical correctness or measured FPS.

MaxRects Packer: https://github.com/soimy/maxrects-packer ; shared pin `maxrects-packer@3.0.0` with Hero Animator; build-time only (MIT license to verify in installed package). `maxrects_layout.mjs`, `atlas_bridge.py`, `pixi_atlas.mjs` preserve RGBA, frame order and metadata, page gutters, shared GPU sources. Native npm resolution blocked EAI_AGAIN; no actual MaxRects execution or GPU claim. MAXRECTS-01.

Playwright: https://github.com/microsoft/playwright-python ; https://playwright.dev/python/ . Python 1.57.0 and local Chromium actually executed. Offline browser visual smoke in scripts/browser_guard.py; no game bundle cost. Inline diagnostic passed, file:// blocked by administrator; BROWSER-01 remains open.
