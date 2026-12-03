---
name: gltf-asset-guard
description: >
  Official Khronos glTF Validator 2.0.0-dev.3.10 for original and optimized GLB;
  preserve scene, texture, materials, animation IDs. Offline Basis Universal support
  only when the Three.js KTX2Loader is actually bundled.
---

# Khronos glTF Validator — enforced model integrity

The pinned official `gltf-validator` validates GLB 2.0 before the original GLB Three visual HTML builder runs. It must reject invalid GLB and require self-contained resources. No silent disabling of validation is permitted.

- `node validate-glb.mjs original.glb --browser-bridge` rejects unsupported `KHR_texture_basisu`, Draco, `KHR_animation_pointer`, `KHR_interactivity`, `KHR_materials_variants`.
- `node validate-glb.mjs source.glb --browser-bridge --offline-basis` authorizes **only `KHR_texture_basisu`**, for the actual single-file HTML pipeline with Three.js KTX2Loader and locally bundled Basis Universal JS/WASM. Draco/animation pointer/interactivity/variants remain blocked. This is NOT permitted when the offline decoder is absent.
- `node validate-glb.mjs source.glb --compare candidate.glb` checks both with the official validator and refuses lost source scene/node/material/animation/skin/camera names or all texture/image data. It is structural integrity, **not** proof of identical appearance.
- Validated KTX2 candidates require Khronos KTX-Software `ktx validate --gltf-basisu`; only these are linked into GLB using exact original PNG byte hashes while retaining fallback source.
- Godot/Unity native WebGL remains the authoritative playable build. The 3D HTML viewer is not a full game. Compare actual browser frames with Playwright/Pixelmatch before approval. Never modify originals.

Source: https://github.com/KhronosGroup/glTF-Validator (Apache-2.0). The module is installed locally only at build time.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md

ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).
