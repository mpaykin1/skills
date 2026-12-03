---
name: glslang-shader-bridge
description: CPU GLSL ES shader validation before WebGL Lint, Spector and RenderDoc.
---
# glslang
Canonical implementation: https://github.com/mpaykin1/skills/tree/db1aade1986c8a2f1e26628b8c5ecfda3313f570/packages/skill-synergy-manager/skills/glslang-shader-bridge
Use signed glslang-tools package; run scripts/validate_shaders.py with manifest of actual complete preprocessed vertex/fragment pairs, explicit ESSL 100 or 300 es. Never add fabricated stubs or use SPIR-V flags for WebGL validation. CPU syntax/link pass does not prove WebGL compatibility or visual quality. Preserve exact variants and source. Route errors to Forge and Fusion, then run WebGL Lint, Spector and uninstrumented browser separately. Do not modify original assets or physics.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
