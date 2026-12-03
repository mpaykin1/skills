---
name: mujoco-motion-quality
description: CPU MuJoCo physics audit and non-regression gate for calibrated rig animation, support contacts, joint limits and inverse dynamics. Combines OpenSim, SciPy, Blender, Rigify and existing visual guards. Use for physical plausibility of original 3D animations, creatures and Sprite Stacking poses.
---
# MuJoCo Motion Quality
Official Apache-2.0 [MuJoCo 3.3.7](https://github.com/google-deepmind/mujoco), optional external isolated `pip install mujoco==3.3.7`. Native package not bundled. Installation unavailable in authoring environment; no actual native simulation performed. Read `references/integration.md`. No fake physics or fabricated quality percentages. Existing all-model identity and visual approval requirements remain mandatory.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
