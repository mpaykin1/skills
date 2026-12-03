---
name: spritestack2d-godot
summary: Genuine MIT SpriteStack2D native Godot 4 source addon integrated into Living Image Animator, using exactly the same approved painted Z-slice source volumes and original full-body actor cel timeline and collisions.
description: Use this skill for native Godot 4 sprite stacking from original source 2x2 orthographic PNG views or faithful projections of approved XY/Z PNG stacks; preserves Godot gameplay, PixiJS/Matter/YUKA browser game, Three.js GLSL and all prior source art checks. Never substitute fake or procedural characters.
---

# SpriteStack2D Godot × Living Image Animator (v0.39.0)

Use the full permanent animation/identity/gait source validation from `../living-image-animator/SKILL.md`. Before building, read `../living-image-animator/references/spritestack2d-godot-integration.md` and original `../living-image-animator/references/LICENSE.SpriteStack2D.txt`.

**Native Godot renderer:** upstream https://github.com/VitSoonYoung/SpriteStack2D pinned at Git revision `65f6d8dee65575ef3ee0f164698a2a1ecf93872b` and official MIT license. Its runtime requires real 2×2 TOP/FRONT/SIDE/BACK source artwork; it is neither a generic Z-slice strip renderer nor a substitute for the separate genuine Three.js full-volume GLSL renderer.

**Workflow:** validate the real original approved scene/GIF/asset ZIP, original full-body cels and per-pose stack provenance → call existing original `blender_delivery.py` (includes Godot core project) → `scripts/spritestack2d_delivery.py` invokes `spritestack2d_vendor.py` and `spritestack2d_bridge.py` → use real artist-supplied four views when present or deterministically project the author-painted source Z-sections without repainting or stretching → build an **additional, runnable native Godot project** using official SpriteStack2D addon. Original actor.gd continues to choose the full-body action and own route/physics, the corresponding approved volume views follow the exact original frame; none of these components re-author or deform character artwork. Static structures and vegetation may use additional volume source views; all original object IDs and >=90% standard eligible coverage remain valid.

Run:
```bash
python scripts/spritestack2d_delivery.py source.png --scene scene.json --out output --fps 24 --seconds 48 --fetch-addon
```

Require real GitHub/network for `--fetch-addon` or a checked authentic source checkout supplied to `--addon-root`. Native project import verification only when actual compatible Godot binary is provided. Preserve all existing PixiJS, YUKA, Matter.js, nipplejs, Three.js, Blender, Godot, FFmpeg, Howler and original GIF/APNG/WebP artifacts. Unsupported source inputs fail visibly; no visually primitive fallbacks or missing actor pose substitution.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md

ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).
