---
name: coal-motion-quality
description: Native Coal CPU self-collision and clearance gate for actual evaluated Blender rig proxies; complements CasADi, Drake, Pinocchio, RBDL, MuJoCo, OpenSim and Sprite Stacking, preserving identity and authored contact policy.
---
# Coal motion quality
Read `references/integration.md` first. Use for reviewed proxy-equipped rigs before baking real volume poses. Missing native dependency, unreviewed geometry or collision is BLOCKED for this gate, not a pass. No deformation of approved 2D art or substitution for physical/visual review.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
