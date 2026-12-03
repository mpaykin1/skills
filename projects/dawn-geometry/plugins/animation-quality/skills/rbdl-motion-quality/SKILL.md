---
name: rbdl-motion-quality
description: RBDL 3.3.1 independent native inverse-dynamics cross-check of Pinocchio and protected SciPy candidates. Fixed-base calibrated unloaded URDF; integrates OpenSim, MuJoCo, Blender and Sprite Stacking. Fail closed without actual native engines.
---
# RBDL motion quality
Read `references/integration.md` before use. Run native RBDL and Pinocchio on identical reviewed scalar-joint models, gravity and samples. Never substitute a synthetic calculation for native execution. Keep original model and motion unchanged. Reject disagreement or regression; route loaded or floating creatures to calibrated MuJoCo/OpenSim, not this limited cross-check. Preserve all existing skills and visual/identity gates.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
