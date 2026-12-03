---
name: location
version: 0.4.0
description: "ЛОКАЦИЯ: 3D-локация по фото через MoGe-2 ViT-S, Depth Anything V2 Small, MobileSAM ViT-T и OpenCV 4 (CPU), с сохранением фототекстуры и экспортом автономного HTML."
---

## META CROSS-SKILL ORCHESTRATOR v0.1.5 — project entry
Before any authorized game-project work, use the current installed `meta-cross-skill-orchestrator` skill; if unavailable, read the baseline at https://github.com/mpaykin1/skills/blob/09d541a9d9b1352fcabb8e12a0c30d73698228e5/meta-assets/projects/meta-cross-skill-orchestrator/SKILL.md. Reuse the same project/stage run_id and checkpoint. Assess every current owner-authored skill, execute applicable tasks in dependency order with real available tools, deduplicate target ownership, and never fan out from a child invocation. Preserve original assets, models, animations, protected branches and authorized scope. Save validated actual code/assets through META ASSETS and sandbox GitHub; verify readback. If no executor is available, mark blocked; never fabricate invocation. This hook applies only to authorized game-project work and grants no unrelated permissions, paid tools, deployment or background tasks.


## Mandatory META CHECKPOINT GUARD v1.2
Before any project work, before risky operations, after every completed stage and before ending this turn, execute the sibling `../meta-checkpoint-guard/SKILL.md` contract. Restore and maintain one stable project `START_HERE.md` and `PROGRESS.json` on the authorized GitHub working branch, save real source/assets to `/META ASSETS/<project_id>/`, update META ARTIFACTS for changed HTML, and verify both durable stores before claiming a stage is saved. Never overwrite original assets or lose previous checkpoints. If a store is unavailable, preserve available bytes and mark the exact pending sync blocker. This gate is mandatory for every project, including partial work and new chats; it does not replace existing quality or runtime gates.


# ЛОКАЦИЯ — real photo to offline 3D HTML

## Trigger

When user provides environment photo and asks for close-reference 3D world, an autonomous HTML location, reconstruction, or «сделай локацию», execute the installed pipeline and provide the finished file if available. Do not merely describe steps when file creation is possible.

## Required four-way synergy (CPU inference)

1. **MoGe-2 ViT-S**: official `Ruicheng/moge-2-vits-normal` with `--device cpu`, `--version v2`, `--glb --maps`: visible textured geometry, camera, UV. No synthetic substitutes.
2. **Depth Anything V2 Small**: official ViT-S from `DepthAnything/Depth-Anything-V2` on CPU provides **relative** depth. `depth_fusion.py` aligns it robustly to MoGe log-depth and limits deformation to at most 12% at full strength while preserving camera rays.
3. **MobileSAM ViT-T**: official `ChaoningZhang/MobileSAM`, `SamAutomaticMaskGenerator` using `vit_t` on CPU; `mobile_sam_cpu.py` creates object-instance masks in `.npz`. These are **not semantic categories**. `segmentation_fusion.py` derives per-vertex confidence from object boundaries. `depth_fusion.py` applies confidence *only to its extra depth displacement*, so near mask seams the original MoGe shape remains protected. A true three-project integrated path, not independent feature output.
4. **OpenCV 4 structural guard**: `opencv_structure.py` applies CPU grayscale/Gaussian/Canny and probabilistic HoughLinesP to the same original photo, selecting long connected structural edges. The confidence raster is UV-sampled in `build_location.py`, combined by per-vertex minimum with MobileSAM boundary confidence, and supplied to `depth_fusion.refine_vertices`. This guard only attenuates *DA-V2 extra displacement*, not MoGe geometry, UV, triangle indices or original photography. Helps preserve long rooflines, façade edges, horizons and other prominent outlines where the photo clearly contains them; it is NOT a 3D line reconstruction or certainty about hidden surfaces. If no qualifying lines, the confidence raster is all ones and no OpenCV-guided change is claimed.
5. **Viewer**: `build_location.py` bakes actual MoGe positions, textures, and optional conservative fused positions into a single self-contained WebGL2 HTML. Desktop and mobile controls, no viewing CDN or external calls.

## Default process

First installation (internet): Linux/macOS `bash scripts/setup_cpu.sh`; Windows PowerShell `powershell -ExecutionPolicy Bypass -File scripts/setup_cpu.ps1`. Model checkpoints downloaded separately at first inference; don't falsely say they are bundled.

Then:

```sh
.venv/bin/python scripts/build_location.py photo.jpg -o /mnt/data/location.html
```

Windows Python: `.venv\Scripts\python.exe`.

CPU speed / precision: `--opencv-max-side 768` can reduce OpenCV workload; `--opencv-guard-pixels 5` sets protection width. `--opencv-min-line-fraction .09` ignores small noisy edges.  `--segment-grid 6` faster but fewer masks; default 10. `--resize 448 --resolution 1 --depth-input-size 392` lighter. Boundary protection radius defaults to `--seam-pixels 4`.

Optional cache: `--from-glb genuine_moge.glb --depth-map original_da_v2.npy --segment-map original_mobile_sam.npz` reuses actual model outputs; segmentation npz has exactly `labels`, unsigned HxW. Can pass `--depth-weights` and `--segment-weights` to reuse official checkpoint paths. `--depth-repo` and `--segment-repo` use existing upstream clones.

Explicit fallback when optional stages unavailable: `--opencv-mode off` skips only OpenCV. `--segment-mode off` skips only MobileSAM. For MoGe+DA-V2 use both `--segment-mode off --opencv-mode off`; for MoGe-only use `--segment-mode off --opencv-mode off --depth-mode off`. **Never** claim MobileSAM or DA-V2 ran in an off-mode build. If GLB only and no photo/map, choose all three off switches explicitly.

## HARD RULES

- Maintain exact photo texture, UVs, camera, triangle indices, source color / architecture, and close-reference geometry. Do not substitute abstract shapes or fake 3D just to produce a file.
- The 3 models plus OpenCV image processing operate on CPU; the browser uses WebGL2 hardware acceleration. One-source-photo cannot recover hidden geometry faithfully.
- OpenCV is image-line analysis, not semantic recognition, new geometry, or automatic perspective calibration. It cannot identify an object category. Do not infer hidden geometry from detected lines.
- MobileSAM is object/instance masking not semantic segmentation. It does not identify what a mask represents. Never say it automatically detected buildings versus trees.
- Prevent cross-object «rubber-sheet» distortions by fading *only Depth Anything corrections* near MobileSAM mask edges and OpenCV long structural lines. Do not remove original triangles based solely on uncertain instance masks.
- Validate geometry finite, segmentation image orientation consistent with UV, no missing materials and offline viewer with no CDN.
- Pin the OpenCV 4 headless binding `>=4.10,<5` and use CPU only. `opencv_structure.py` has no new learned weights.
- Source repository/weights are independent and NOT included; preserve upstream license references. Small Depth Anything ViT-S is Apache-2.0 (do not silently substitute models with other licenses).
- If source inference cannot be run, accurately distinguish integrated code from real executed inference; no ungrounded graphic fidelity metrics.
- User's outcome is the HTML itself, not reports. Keep outputs minimal, link only files that exist.

Sources: `reference/MOGE.md`, `reference/DEPTH_ANYTHING_V2.md`, `reference/MOBILESAM.md`, `reference/OPENCV.md`.

# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)

Решение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».

## Правило

1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.
2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.
3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.
4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).
5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.
6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».
7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills).

ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).
