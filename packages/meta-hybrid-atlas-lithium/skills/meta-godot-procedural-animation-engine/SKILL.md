---
name: meta-godot-procedural-animation-engine
description: Перенос оригинальных процедурных алгоритмов Godot 4.8 в HYBRID, Three.js и нативный WebGL2; IK, суставы, динамика скелета, механизмы и живые существа. Используй для процедурной анимации с сохранением моделей, контактов и анатомии.
---
# META GODOT PROCEDURAL ANIMATION ENGINE v0.1.0

Единый модуль пакета META HYBRID × ATLAS × LITHIUM, не отдельный рендерер. Применять совместно с ../meta-hybrid-atlas-lithium/SKILL.md, META FINISH FAST и SOLID MOTION GUARD по каноническим путям index. Для игровых сцен также animated-world-guard. Сохранять исходный риг, локальные оси, клипы, контакты, материалы и все механики.

## Реализованный срез — TwoBoneIK3D position solver
Источник: Godot 4.8-stable, scene/3d/two_bone_ik_3d.cpp, функция _process_joints, blob 43c46fca1f634f5cd9b6f06649585f7e640ec355.
https://github.com/godotengine/godot/blob/4.8-stable/scene/3d/two_bone_ik_3d.cpp
Исполняемый перенос: [two-bone-ik.mjs](two-bone-ik.mjs). Лицензия MIT и исходные copyright сохранены в файле.
API twoBone(root,target,pole,L,M,previous=null) -> {mid,end}, трехмерные координаты в едином пространстве. Внешняя цель ограничена длиной цепи; внутренняя — разностью длин; средний сустав рассчитывается пересечением окружностей с выбором ближней к pole точки. Дополнительная защита адаптера для нулевой дистанции и вырожденного pole использует предыдущую позу. Не утверждать полный перенос Godot Skeleton3D: реализована только позиционная часть, не quaternion pose cache, rest transforms, virtual end или blending.
Используй фиксированный шаг 1/120 или 1/60 секунды, единый clock и предыдущую позу. В Three.js/GLB адаптер должен вычислять локальные кватернионы из мировых направлений с учетом rest basis и родительских transforms, не перезаписывать physics root. В WebGL2 передавать bone palette после решения на CPU, не добавлять отдельный игровой physics engine. Для Sprite Stacking — только офлайн вычисление оригинальных полных объемных кадров; не деформировать уже утвержденные спрайты. Для Real ASCII сохранять исходный рендер и накладывать глифы после решения позы.

## Последующие атомы (не реализованы)
1. Three.js/GLB quaternion/rest-space adapter и foot-lock с контактом в единственном физическом мире.
2. FABRIK, CCDIK, JacobianIK, SplineIK — перенос из зафиксированных фактических исходников, ограничение суставов и итераций, проверка недостижимых целей.
3. SpringBoneSimulator, collision, angular velocity limits, LookAt, constraints, twist и retarget — сохранять длины и оси, проверять при просадках FPS.
4. SkeletonModifier/AnimationTree — явный порядок base clip -> contact IK -> constraints -> secondary motion -> render, без повторной модификации позы.
5. SoftBody, GPUParticles — отдельные GLSL/physics модули только после проверки лицензий и исходного кода.
6. Реальные адаптеры HYBRID/Atlas Lithium/Real ASCII/Sprite Stacking, затем независимое сравнение с Godot на одинаковом риге и целях. WASM только если профилирование подтверждает преимущество.
Не считать перечисленные планы выполненными. Не выпускать игру до SOLID MOTION GUARD и animated-world-guard; отсутствие фактического сравнительного прогона означает, что паритет Godot не подтвержден.
