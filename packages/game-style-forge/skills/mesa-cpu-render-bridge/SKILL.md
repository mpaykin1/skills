---
name: mesa-cpu-render-bridge
description: Verified CPU OpenGL/EGL rendering route for graphics skills using Mesa llvmpipe; no hardware GPU required.
---
# Mesa llvmpipe
Official documentation: https://docs.mesa3d.org/drivers/llvmpipe.html
Canonical implementation: https://github.com/mpaykin1/skills/tree/a7342773741f4c2b551ee15e9aac2ed416532d04/packages/skill-synergy-manager/skills/mesa-cpu-render-bridge
Use signed distro Mesa packages in disposable Linux worker and run scripts/cpu_probe.py. Require actual llvmpipe renderer and successful shader compilation, draw and pixel readback. No synthetic imagery may replace game assets. Blender Cycles CPU is separate from OpenGL/Eevee; verify actual renderer. Godot Compatibility uses native context, not dummy headless rendering; verify real frame. Chromium SwiftShader remains separate. Vulkan needs Lavapipe separately. RenderDoc requires compatible native capture. Never infer phone FPS from CPU rendering.
Pipeline: actual generated ESSL -> glslang -> native CPU rendering where applicable -> WebGL Lint and Spector in separate contexts -> uninstrumented Playwright and device measurements. Preserve source art, geometry, animation, alpha, camera and physics. Route issues to Forge, Blender, Sprite Stacking/GIMP or Godot. No changes to protected meta6; no claimed visual improvement without actual game output. No debug code in releases.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
