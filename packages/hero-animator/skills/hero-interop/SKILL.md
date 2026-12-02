---
name: hero-interop
description: Use when passing authorized 3D GLB assets from Voxel, Blender, Casual or Fusion to the one existing Hero Animator plugin via glTF-Transform 4.5.1.
---

# Hero Animator — cross-skill glTF compatibility

For glTF-Transform 4.5.1, use `node skills/hero-animator/scripts/gltf_prepare_compat.mjs SOURCE.glb OUT.glb` from the plugin root with dependencies installed. This is a tiny compatibility entrypoint for the original (unchanged) Hero `gltf_prepare.mjs`; it maps the removed `Node.getParent()` API to `getParentNode()` before loading the original script. Do not duplicate Hero Animator, replace approved artwork, or auto-start player animations. Preserve original files. Require real GLB roundtrip and scene render confirmation before claiming completed integration. Once the original source adopts `getParentNode()` directly this shim is obsolete; prefer a direct source fix in that release.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md
