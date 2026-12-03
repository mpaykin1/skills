---
name: opensim-motion-quality
description: OpenSim 4.6 native CPU kinematic quality gate for approved calibrated 3D motion; FreeMoCap marker references, SciPy anchored coordinate smoothing, original Blender rig and Sprite Stacking identity protection. Role: quality.
---
# OpenSim — биомеханический контроль движений

Use alongside Animation Quality, FreeMoCap, Rokoko, MediaPipe, DeepLabCut, Rigify, Animation Layers and OpenSubdiv. Read `references/integration.md` before running. This optional stage compares actual model coordinate bounds and evaluated ground marker locations with measured reference targets. It is not a generic human/monster anatomy generator or an inverse-dynamics tool. Reject unsupported source/model/mapping or missing native dependencies; never report a synthetic run as a production animation improvement. Preserve every existing skill, asset, rig, layer, authored contact/event and original file. Only deliver improved actual visuals after native evaluation, retargeting and visual review.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
