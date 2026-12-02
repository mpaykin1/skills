---
name: voxel-game-creator-recast
description: "Маршруты NPC по локальной навигационной сетке Recast/Detour в Voxel Game Creator; использует имеющийся Yuka AI и неизменённые Ragnagrok/Blockbench модели."
---

# Recast Navigation JS bridge for Voxel Game Creator

Use the existing Voxel Game Creator plugin and `skills/voxel-game-creator/scripts/generate_game.py`, not a new game engine or fake scene. Real MIT Recast Navigation JS v0.44.0 + `@recast-navigation/three` create a bounded navmesh and Detour path. The existing MIT Yuka Vehicle and `FollowPathBehavior` follow the resulting waypoints. This applies only to `--engine browser|server|both|all` (Lumenwild browser and Voxelize Three.js client).

Default `--nav-mode auto` tries pinned npm dependency install; `--nav-mode required` is fail-closed; `--nav-mode off` preserves original straight Yuka patrol. Requires `--npc-mode auto|required` and active Yuka npm dependency. To define static blocker boxes use `--nav-obstacles skills/voxel-game-creator/examples/recast-obstacles.json`. Existing authored Ragnagrok props automatically contribute static navigation footprints. Source checkout only on demand: `scripts/download_recast_navigation.py --out ./recast-src` (requires git+internet). Keep MIT notice `references/RECAST-NAVIGATION-LICENSE.txt`.

**The hero, its 3D/2.5D visual identity, controls and animation states are untouched.** Recast does not implement physics colliders, authoritative Rust NPC simulation, dynamic obstacle avoidance, or navigation for Vesper, Minecraft-W, Blockwild, Luanti, or Ragnagrok Studio. Voxelize terrain uses the current static approximate decoration plane, not replicated server chunks. Do not assert real obstacle avoidance on live voxel changes or a published playable URL without actual verification. If the WASM navmesh cannot be initialized, runtime warns and falls back to original authored Yuka waypoints. If a specific navmesh path is disconnected, that NPC is not spawned rather than steering through blocked space.

Refer to `skills/voxel-game-creator/references/recast-navigation.md` for exact pipeline, limitations, and parameters. Preserve all other engines and sources in the parent skill; do not create alternate plugin identities.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md
