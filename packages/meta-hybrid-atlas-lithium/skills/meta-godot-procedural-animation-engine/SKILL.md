---
name: meta-godot-procedural-animation-engine
description: Перенос оригинальных процедурных алгоритмов Godot 4.8 в HYBRID, Three.js и нативный WebGL2; IK, суставы, динамика скелета, механизмы и живые существа. Используй для процедурной анимации с сохранением моделей, контактов и анатомии.
---
# META GODOT PROCEDURAL ANIMATION ENGINE v0.4.0

Единый модуль пакета META HYBRID × ATLAS × LITHIUM, не отдельный рендерер. Применять совместно с ../meta-hybrid-atlas-lithium/SKILL.md, META FINISH FAST и SOLID MOTION GUARD по каноническим путям index. Для игровых сцен также animated-world-guard. Сохранять исходный риг, локальные оси, клипы, контакты, материалы и все механики.

## Реализованный срез — TwoBoneIK3D position solver
Источник: Godot 4.8-stable, scene/3d/two_bone_ik_3d.cpp, функция _process_joints, blob 43c46fca1f634f5cd9b6f06649585f7e640ec355.
https://github.com/godotengine/godot/blob/4.8-stable/scene/3d/two_bone_ik_3d.cpp
Исполняемый перенос: [two-bone-ik.mjs](two-bone-ik.mjs). Лицензия MIT и исходные copyright сохранены в файле.
API twoBone(root,target,pole,L,M,previous=null) -> {mid,end}, трехмерные координаты в едином пространстве. Внешняя цель ограничена длиной цепи; внутренняя — разностью длин; средний сустав рассчитывается пересечением окружностей с выбором ближней к pole точки. Дополнительная защита адаптера для нулевой дистанции и вырожденного pole использует предыдущую позу. Не утверждать полный перенос Godot Skeleton3D: реализована только позиционная часть, не quaternion pose cache, rest transforms, virtual end или blending.
Используй фиксированный шаг 1/120 или 1/60 секунды, единый clock и предыдущую позу. В Three.js/GLB адаптер должен вычислять локальные кватернионы из мировых направлений с учетом rest basis и родительских transforms, не перезаписывать physics root. В WebGL2 передавать bone palette после решения на CPU, не добавлять отдельный игровой physics engine. Для Sprite Stacking — только офлайн вычисление оригинальных полных объемных кадров; не деформировать уже утвержденные спрайты. Для Real ASCII сохранять исходный рендер и накладывать глифы после решения позы.

## Реализованные математические ядра v0.2
[chain-motion.mjs](chain-motion.mjs) — автономный ES module, без внешних зависимостей.
- ccd(points,target,{iterations,maxAngle,tolerance}): позиционный перенос цикла ancestor backwards / joint forwards из Godot 4.8-stable scene/3d/ccd_ik_3d.cpp, blob 71b7a19c8dd1ed77d1ef2d173ad2ff402634f5ac. Вращает потомков в едином пространстве.
- jacobian(points,target,options): перенос cross-product angular correction с angular_delta_limit из jacobian_ik_3d.cpp, blob 7f3e1bff0fd3d8d30cd206e7ca1f954d835385f1. Коллинеарность и локальные минимумы могут остановить сходимость, сохраняй исходный bend и контролируй residual.
- springTail(root,forward,length,state,dt,options): перенос Verlet update + length projection из spring_bone_simulator_3d.cpp, blob f8780f4f65f5d751e7f06eab874798b0b19bcecd. Только world-aligned fixed-step ядро, без Godot center transforms, colliders и axis-lock.
- limitAngular(previous,destination,maxVelocity,dt): shortest-arc quaternion SLERP из limit_angular_velocity_modifier_3d.cpp, blob 915bebbf4ddd5b4caabadd781b90bb5d24b2c900. Quaternion [x,y,z,w], скорость rad/s.
- fabrik(points,target,options): независимый классический forward/backward solver, НЕ перенос оригинального Godot; путь к исходнику Godot не подтвержден.
- spline(points,path): независимое упрощенное fitting ядро для открытой полилинии с пересечениями sphere/segment. Исходник Godot spline_ik_3d.cpp, blob d7ecae896a254b97b594d5142c879d11aa1f4ff9, изучен; tilt, closed curves, end fade и quaternion cache оригинала НЕ перенесены.
API принимает finite world-space vectors [x,y,z]. Возвращаемые позиции не мутируют вход. Использовать fixed dt, исходные длины, bounded iterations; сохранять остаточную ошибку, не объявлять достижение цели при остатке выше допуска. CCD/Jacobian не реализуют Godot per-joint rest-axis projection/limitation. Не считать iteration cap анатомическим ограничением.

## Кватернионный слой v0.3
[pose-motion.mjs](pose-motion.mjs):
- disperseTwistEven(poses,axes,twist): перенос EVEN cumulative correction из Godot 4.8-stable bone_twist_disperser_3d.cpp blob 66f16096700331e5a7fe331df3db38a30e679f1c. Угол twist передается явно; его автоматическое извлечение, weighted/custom modes не перенесены.
- lookAtLocal(current,forwardAxis,direction,weight): независимый минимальный swing solver в parent space; не полный Godot LookAtModifier3D (нет primary/secondary limits, rest-aware transitions).
- copyRotation(current,reference,amount): независимый local quaternion constraint; не полный Godot BoneConstraint и его subclasses.
- retargetLocal(sourceRest,sourcePose,targetRest,axisMap): независимый перенос local rotation delta с явно заданным axis mapping; не полный Godot RetargetModifier3D (нет translation, scale, skeleton profile).
- evaluatePose(base,{contact,constraints,secondary,final},dt): независимый порядок модификаторов, свежая копия base pose, без изменения physics root. Это не Godot AnimationTree.
- applyThreeChain(THREE,bones,points,weight): адаптер world position -> local quaternion для прямой цепи костей Three.js с равномерным масштабом родителей, сохраняющий bone.position. Вход points от позиционных решателей. Нельзя применять к цепям с nonuniform scale, промежуточными узлами или root mismatch. Реальный запуск в Three.js/GLB еще не подтвержден.
Проверить применимость модели до вызова, сравнивать FK-результат с target и длинами в мировом пространстве, не считать host adapter готовой интеграцией. Не деформировать утвержденные Sprite Stacking cels. В модуле сохранена MIT-атрибуция Godot.

## Локальный риг TwoBoneIK — кандидат
[rig-two-bone.mjs](rig-two-bone.mjs) экспортирует solveRigTwoBone({root,target,pole,upperOffset,lowerOffset,parentWorld,upperLocal,lowerLocal,worldScale,previous}). Это независимый host-адаптер поверх исходного позиционного ядра, не порт Skeleton3D. Входные позиции в мировых координатах, offsets — исходные локальные векторы костей, quaternion [x,y,z,w], допустим только положительный равномерный масштаб. Возвращаются локальные кватернионы и FK-позиции, targetError и solverError. Корень физики и длины не изменяются; previous используется для выбора непрерывного полушария кватернионов и поддержки вырожденного pole. Не передавать feedback позы предыдущего кадра вместо текущей базовой анимации. В существующем автономном HTML v0.2 адаптер применён к двухкостной цепи с отрисовкой из FK; проверены все семь режимов в Chromium. Для готовности игровой интеграции ещё необходимы исходный GLB/Three.js риг, контакт стоп, лимиты суставов и независимый паритет с Godot. Нативный релиз скилла не подтверждён.

## Living Motion v0.4
[living-motion.mjs](living-motion.mjs) — дополнительные исполняемые модули.
- solveLink(a,b,rest,wa,wb,stiffness) — прямой перенос squared-length link correction из Godot 4.8-stable modules/godot_physics_3d/godot_soft_body_3d.cpp, blob 627fdfb08e0e7d556de861b7666875af8889519f. SoftMesh объединяет fixed-step integration, inverse masses, pins, links, damping и sphere projection. Не полный SoftBody3D: нет self-collision, broadphase, аэродинамики оригинала или volumetric mesh.
- projectSphere — адаптация _collide_sphere из scene/3d/spring_bone_collision_sphere_3d.cpp, blob c49657d66fe813ad9d2da934d916ed6e797f8db0. Для SpringBone необходимо дополнительно соблюдать длину цепи и проверять совместимость ограничений.
- PosePlayer — независимый проигрыватель quaternion pose clips, smoothstep crossfade из текущей отображаемой позы, события пересечения времени, без root motion. Исходники AnimationTree state machine и blend tree изучены, полный перенос не заявляется. Samplers обязаны возвращать одинаковое число нормализованных кватернионов; длительности положительны, события в пределах клипа. Вызывать до contact IK, constraints и secondary motion.
- GPUSparks — независимая WebGL2 transform-feedback симуляция, ping-pong buffer, GPU lifetime/respawn/velocity, без CPU readback; не полный Godot GPUParticles3D. Исходник Godot particles.glsl (blob 20aa6c2084549faa91bf5ae07b73387880d1656e) изучен. Требуется runtime WebGL2 проверка, отдельный draw shader и явное освобождение ресурсов. При отсутствии WebGL2 использовать CPU fallback, не маркировать как GPU.
- Демонстрация ткани, разворота и CPU fallback проверена в Chromium на двух размерах экрана (через set_content); file:// и WebGL2 недоступны в проверочной среде. Демонстрация отдельно собрана для браузера, не является проверкой всех API данного ES module. Не обещать GPU PASS или паритет Godot.
 
## Последующие атомы (не реализованы полностью)
1. Three.js/GLB — фактическая интеграция и проверка на исходном риге; foot-lock и единая контактная физика.
2. Подлинный Godot FABRIK и полный SplineIK; ограничения осей и суставов CCD/Jacobian.
3. SpringBone collision, center transforms, bone-local constraints; полные LookAt, BoneConstraint (подклассы), BoneTwistDisperser, RetargetModifier.
4. SkeletonModifier/AnimationTree — полный граф состояний, blend spaces, synchronized clocks, influence и интеграция PosePlayer с оригинальными клипами.
5. SoftBody — self-collision и точные контакты; GPUParticles — реальная GPU-проверка, материалы, коллизии и LOD. Полный перенос этих классов не завершён.
6. Реальные адаптеры HYBRID/Atlas Lithium/Real ASCII/Sprite Stacking; независимая проверка Godot на одинаковом риге и целях. WASM только при подтвержденном профилированием преимуществе.
Не выдавать математические ядра за полные классы Godot. Не выпускать игру до SOLID MOTION GUARD и animated-world-guard; без сравнительного прогона паритет Godot не подтвержден.
