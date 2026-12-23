---
name: organic-irregularity
description: Apply physically motivated irregularity, erosion, damage and anti-repetition to game environments and procedural animation. Use whenever adding or modifying scenery, roads, ruins or terrain.
---
# META ORGANIC IRREGULARITY ENGINE
Preserve original art direction and gameplay. Use deterministic seeded variation, world-space correlated noise and material-specific damage masks. Never randomize every vertex independently. No visually perfect straight edges or pristine environment objects, including functional structures. Apply visible subtle wear or deformation without compromising function.
## Modules
Geometry Distortion: irregular contours and bevels; Fracture Engine: branching cracks, chips and debris; Surface Aging: corrosion, stains and fading; Structural Deformation: tilt, settlement and sag; Natural Erosion: drainage and wind; Organic Borders: irregular terrain transitions; Vegetation Intrusion: roots and moss in damp cracks; Material Variation: correlated roughness and color; Anti-Repetition: varied silhouettes, scale and rotation; Asymmetric Architecture: plausible structural variation; Natural Distribution: clustered placement; Historical Damage: coherent repairs and damage; Microgeometry: surface relief; Dynamic Decay: bounded persistent changes; Physical Consistency: matching colliders; Organic Animation: correlated motion with phase variation; Irregularity Guard: inspect repetitive contours and patterns.
## Road rules
Generate shared irregular seams between slabs, vary height and tilt, bevel chipped corners, branch cracks from stress points, add exposed aggregate, puddles in depressions, dirt and vegetation in seams. Use actual silhouette geometry for large damage and shader relief for fine detail. Avoid gaps that trap vehicles unless intended. Asphalt and swamp edges must not be rectangular masks.
## Integration
Use existing project geometry, materials and animation systems. Three.js: indexed BufferGeometry, instancing and seeded variation; GLSL: world-space noise, roughness and normal variation. Preserve navigation, contact surfaces and collision bounds. Coordinate with Atlas Lithium for LOD and instancing, HYBRID Living Engine for motion, and Precision Guard for gameplay consistency when available. Do not claim integration unless actually performed.
## Mandatory workflow
Identify material, age, forces and drainage; generate correlated damage at macro, meso and micro scales; update collision where necessary; preserve mobile performance; inspect from gameplay camera for obvious grids, repeated shapes and artificial straight boundaries. Correct all visually perfect regularity in environmental assets. Do not replace original assets unnecessarily.

## Mandatory microdetail library
Bent metal edges; protruding nails; bent bolts; torn wires; peeling paint; blistered plaster; missing bricks; crumbling mortar; rust streaks; cobwebs; broken glass; splintered boards; exposed roots; compressed soil; rain gullies; stones in cracks; dry leaves; trapped litter; faded signs; worn road markings; tilted signs; sagging fences; crushed cans; variable tire ruts; dried mud splashes; water droplets; torn cloth; metal pinholes; root-heaved asphalt; fungi and lichens; soot; broken branches; stripped bark; sheltered dust.
Dynamic: swinging wires; falling concrete dust; rattling loose parts; fluttering cloth; dripping cracks; windblown litter; moving grass; settling structures.
Usage: worn handles; lock scratches; impact dents; drag marks; worn stairs; footprints; torn stickers; raised welds; repair patches.
Aging: efflorescence; concrete delamination; blistered rust; swollen wood; darkened end grain; lime deposits; mold beneath eaves; sun fading; spiderweb microcracks.
Terrain: gullies; anthills; burrows; crumbling shoulders; embedded stones; hummocks and hollows; dry grass patches; eroded puddle edges; exposed soil strata.
Reactive: vibration-induced plaster shedding; collision debris; wheel mud deformation; brittle slab edge breakage; surface runoff; debris accumulation in hollows; wind-driven damaged structures.
Apply material-appropriate details with coherent age, exposure, gravity and contact. Every environment asset receives visible irregularity, but do not apply every detail to every asset. Use seeded spatial clustering, shared seam geometry, bounded displacement and distance-based detail budgets.

## v1.2 — дополнительные обязательные микродетали
- Микродеформации: волнистый металл, скрученные края, разная толщина досок, кривые рамы, продавленные ступени, вытянутые отверстия, перекошенные петли.
- Микротекстуры: поры, каверны, песок, щебень, царапины, переменная шероховатость, въевшаяся грязь, слои краски, окисление.
- Следы времени: вросший металл, погребённые предметы, старые фундаменты, заплатки, следы демонтажа, обломанные крепления, гниль.
- Природа: перья, раковины, коконы, сухие стебли, семена, следы насекомых, иней, разноцветные лишайники.
- Свет: влажные блики, микротени трещин, отражения масла, просвечивание ткани, переменный блеск металла, свет через отверстия, радужная плёнка воды.
- Анимация: разные амплитуды, асинхронность, непериодическое мерцание, порывы ветра, неритмичные капли, неравномерное вращение, вибрация креплений.
Применять по материалу и причинности; использовать стабильные пространственные seed, LOD и ограничение частиц. Ни один объект окружения не оставлять идеально ровным.

## v1.3 — 50 additional microdetails
- Roads: crumbling slab joints, sunken manholes, protruding old asphalt, crushed gravel, paint in cracks, broken curbs, bitumen leaks, buried drains, loose cobbles, old tire impressions.
- Buildings: sagging beams, separated panel joints, pulled screws, bent grilles, torn downpipes, trim remnants, broken lintels, missing vents, torn insulation, hanging roofing felt.
- Machinery: worn gear teeth, stretched chains, torn belts, leaking seals, dented covers, cracked gauges, bent levers, grease leaks, loose springs, uneven roller wear.
- Vegetation: perforated leaves, broken thorns, dry grass tips, bent stems, exposed roots, irregular hollows, peeling bark, eaten leaves, flattened plants, rotten fruit.
- Water and mud: swamp bubbles, floating leaf fragments, mud crust, dried silt cracks, foam islands, receding water marks, suspended sand, irregular ice crust, rust streaks, mud seepage under slabs.
- Couple damage causally: cracks collect water, erosion enlarges cracks, roots exploit and widen them. Use shared moisture and damage fields; preserve collisions and performance.

## v1.4 — 60 additional details
- Disaster: melted metal edges; charred wood; blistered paint; radial impact cracks; solidified melt droplets; embedded fragments; inward-dented doors; twisted beams; thermal warping; irregular burn boundaries.
- Vehicles: flat tires; cracked rubber; dented rims; sagging bumpers; broken headlights; peeling chrome; cracked mirrors; missing wipers; faded plates; vegetation through bodywork.
- Fences: sagging mesh; broken links; twisted barbed wire; leaning posts; missing rivets; split welds; broken finials; splintered rails; improvised wire fasteners; trapped litter.
- Fabric and paper: frayed tears; loose threads; uneven folds; burn holes; unraveled seams; soaked newspapers; curled posters; faded prints; paper stuck to ground; torn straps.
- Ground and rock: layered fractures; mineral veins; exfoliation; exposed crystals; stone chips in depressions; slope debris; root impressions; cavities under stones; mineral stains; uneven soil compaction.
- Atmosphere: local dust eddies; variable fog density; obstacle-induced turbulence; broken smoke trails; particles in light shafts; heat shimmer; uneven condensation; leaf vortices; variable droplet fall speed; moving branch shadows.
### Damage Continuity
Propagate coherent damage traces across adjacent surfaces using shared event position, direction, material and age. Keep collision geometry consistent with visible damage. No perfectly straight environmental elements; every asset must show visible irregularity. Use seeded variation, distance LOD and bounded particle budgets. Do not claim runtime integration without implementation.

## v1.5 — 60 дополнительных микродеталей
Concrete: delamination around rebar; exposed tie wire; formwork marks; irregular construction joints; spalled cover; anchor cracks; cement drips; exposed aggregate grains; damaged mounting sockets; shrinkage marks.
Tunnels: hanging roots; mineral runoff deposits; tiny stalactites; bulging masonry; leaking pipe joints; leak deposits; broken cable ducts; settled supports; wall-side silt; exposed old utilities.
Wood: missing knots; insect galleries; swollen fibers; moisture-warped boards; open joints; residual varnish; blackened fastener areas; uneven wear; splinters; old saw marks.
Electrical: tilted lamps; cracked shades; scorched sockets; sagging cable bundles; broken junction boxes; exposed wire ends; dirty reflectors; uneven damaged lamp glow; torn cable clamps; intermittent faulty-contact sparks (visual simulation only).
Biological: empty nests; insect clusters; mycelium on rotten wood; dried algae; animal traces; fur caught on fences; gnawed holes; pollen on water; larval shells; young shoots among dead vegetation.
Small objects: bent washers; broken buttons; ceramic shards; deformed bottle caps; crushed plastic containers; broken keys; torn ropes; scattered fasteners; tool fragments; flattened springs.
### Nested Irregularity
Apply correlated irregularity at macro (silhouette), meso (components), micro (chips) and shader (pores and fine cracks) scales. Use persistent seeded damage fields; preserve shared boundaries and load-bearing contact. Avoid independent vertex jitter. Use silhouette geometry only where visible, shader relief for small details, and distance-based LOD. No visually pristine environmental assets. Preserve gameplay and mobile performance.

## v1.6 — Material Memory and 60 microdetails
Material Memory: persist spatially correlated traces of pressure, heat, moisture, friction and impact; use seeded masks and bounded sparse state for interactive changes. Match material response, preserve collisions and mobile budgets.
- Brickwork: varied brick thickness, protruding corners, old whitewash, crushed edges, mortar bulges, joint voids, frost spalling, clay inclusions, displaced courses, bricked-up openings.
- Glass: network microcracks, iridescent weathering, sand scratches, cloudy patches, irregular shard edges, residual putty, dried rain droplets, peeling mirror backing, internal bubbles, distorted reflections.
- Plastic and rubber: stress whitening, broken clips, solar warping, delaminated seals, distorted hoses, glue residue, cracked insulation, pressure marks, faded patches, irregular tear edges.
- Furniture and interiors: compressed seats, exposed springs, peeling veneer, loose legs, furniture drag marks, swollen floorboards, torn wallpaper edges, removed picture silhouettes, broken handles, old carpet stains.
- Snow and ice: dirty snow layers, broken icicles, irregular melt boundaries, trapped air bubbles, frozen footprints, ice on wires, obstacle-driven drifts, melt patches around rocks, compressed crust, frozen splashes.
- Micro-motion: sliding droplets, vibrating webs, moving loose threads, peeling paint, swaying icicles, windblown sand, wet paper deformation, rattling glass, pulsing mud bubbles, falling snow clumps. Use visibility and distance budgets; do not simulate invisible details.

## v1.7 — Environmental History
Трубы: раздутые трубы, деформированные фланцы, выдавленные прокладки, покосившиеся вентили, следы хомутов, наросты сварки, сорванная резьба, разлохмаченная изоляция, конденсат, струйки пара.
Мосты и рельсы: искривлённые рельсы, расколотые шпалы, выступающие костыли, размытый балласт, провисшие секции, смещённые опоры, разрушенные компенсационные швы, неравномерное натяжение тросов, распушённые канаты, следы трения.
Город: смятые ящики, покосившиеся урны, сломанные будки, деформированные конусы, выцветшие вывески, слои афиш, прогнутые сиденья остановок, разбитые светофоры, сорванные таблички, перекошенные крышки контейнеров.
Лес: гнилые шишки, скорлупки, скелетированные листья, кусочки коры, переплетённые веточки, продавленный мох, полые гнилые пни, неправильные грибные наросты, звериные тропы, скопления хвои.
Пустыня: асимметричные гребни, ветровые борозды, занесённые ступени, обточенные углы, оголённые фундаменты, соляные корки, треснувшая глина, наносы в помещениях, полузасыпанные обломки, следы движения песка вокруг препятствий.
Человеческие следы: процарапанные надписи, самодельные указатели, неровно заколоченные окна, засохшая изолента, самодельные подпорки, остатки узлов, разобранные кострища, копоть свечей, заброшенные укрытия, неровные заплаты.
Environmental History: размещать детали причинно связанными группами, учитывая последовательность событий, материал, возраст и воздействие среды. Сохранять функциональность, коллизии и LOD. Все объекты окружения имеют заметную нерегулярность.

## v1.8 — Contact Irregularity
Границы материалов: рваные переходы асфальта в грунт, грязь в порах камня, цемент на металле, истончение краски, неровные границы коррозии, вкрапления материалов, отслоения краёв покрытий, смешивание песка и земли, размытые влажные границы, зарастание стыков.
Крыши: приподнятая черепица, продавленные листы, отсутствующая черепица, разорванные мембраны, мох между элементами, смещённые коньки, проросшие желоба, гнилые карнизы, погнутые антенны, птичий помёт.
Лестницы: разный износ ступеней, сломанные балясины, выступающие крепления, протёртые пороги, смещённые площадки, выкрошенные пандусы, отслоившиеся противоскользящие покрытия, деформированные поручни, камешки в стыках, следы движения людей.
Под водой: раковины на конструкциях, колонии водорослей, донные отложения, коррозионные каверны, клубки верёвок, заиленные предметы, покачивающиеся растения, пузырьки из полостей, размытые основания, органические плёнки.
Механика: задиры, овальные отверстия шарниров, срезанные головки креплений, усталостные трещины, следы изгиба, неравномерные зазоры, люфт, смещённые оси, стружка, выдавленная смазка.
Свет: затенение пор, блики песчинок, тени отслоившейся краски, рассеивание в мутном стекле, просвечивающие края листьев, отражения в каплях, цветовые рефлексы ржавчины, свет через повреждённые решётки, блики соли, прерывистые отражения деформированного металла.
Contact Irregularity: использовать маски контакта и историю взаимодействий для следов давления, трения, грязи, износа и деформации. Применять детерминированные маски, ограниченный бюджет декалей и LOD. Не нарушать коллизии и функциональность. Ни одного визуально идеально ровного объекта окружения.

## v1.9 — Weather Response
Крепления: выступающие шляпки гвоздей, расколотые дюбели, смятые заклёпки, отпечатки шайб, трещины вокруг заклёпок, сорванные кронштейны, неровный герметик, выдавленный клей, пустые отверстия крепежа, разрушенные монтажные пазы.
Керамика: отслоившаяся глазурь, треснувшие изразцы, выпавшая мозаика, разноуровневые плитки, тёмная затирка, сколы с глиной, вздутия облицовки, остатки клея, микротрещины глазури, неравномерные отражения.
Кожа: растянутые швы, потёртые складки, расслоенные края, выступающий наполнитель, продавливание, выцветание, отслоение покрытия, проколы, разбухание, старая штопка.
Коммуникации: кабели под асфальтом, разрушенные края колодцев, смещённые ливневые решётки, мусор под решётками, остатки датчиков, обломки светоотражателей, разбитые ограничители, основания столбов, остатки креплений знаков, размытые траншеи.
Интерьеры: отпечатки в пыли, провисшие потолочные панели, осыпавшаяся побелка, пятна протечек, неровные края линолеума, разошедшиеся швы пола, перекошенные ящики, следы снятых полок, оборванные шнуры, полости за обоями.
Погода: брызги на выступах, локальное намокание бетона, потемнение древесины, неравномерное испарение луж, сдувание пыли, снег в трещинах, разбухание бумаги, грязевые потёки, срыв капель ветром, высыхание следов колёс.
Weather Response: использовать общие поля осадков, ветра, температуры и влажности; материал определяет скорость намокания, высыхания и деформации. Детерминированные локальные маски, ограниченный бюджет частиц, LOD, сохранение коллизий. Не допускать идеально ровных объектов окружения.

## v2.0 — procedural implementation roadmap
Mandatory modules: Stress Map (stress-driven branching cracks); Gravity Damage (bounded sag and settlement); Edge Wear (unique chipped edges); Damage Propagation (adjacent damage); Organic Seams (shared irregular boundaries); Age Gradient (exposure-driven aging); Micro Shadow (relief and ambient occlusion); Persistent Damage (chunk-local event state); Anti-Grid (remove visible artificial grids); Procedural Diversity (seeded variants).
Implementation order: shared seeded seam geometry, chipped slab meshes, material-specific GLSL masks, contact and drainage maps, instanced debris, bounded animation, persistent damage, mobile LOD. Preserve original assets and update colliders for significant geometric changes. Store each new discovered technique in this skill with its source, license, implementation status and integration constraints. Never claim an unimplemented module is working.
Reference implementation: scripts/irregularity.mjs provides deterministic shared edge sampling and seeded material parameters; remaining modules are specifications.

## v2.1 — executable chipped slab geometry
Use `scripts/slab.mjs`: `slabGeometry(THREE,{width,depth,height,seed,damage})` produces a closed indexed slab with individually chipped corners, nonplanar top and deterministic tilt. `chippedSlab` exposes the same vertex/index arrays for static collision integration. Keep collision and visual transforms identical. Fine cracks, aggregate, moss and stains remain material-layer tasks; do not claim that this mesh implements them. Next: shared curved seam geometry with bounded gaps, branching fracture paths and debris meshes. Preserve all previous modules and add reusable implementations incrementally.

## v2.2 Fracture and shared seams
Use scripts/fracture.mjs: fractureSlab returns seeded branching crack paths sampled against the actual slab top, plus debris placement descriptors. crackGeometry creates tapered surface ribbons for Three.js; use a dark rough material with DoubleSide. sharedSeam returns deterministic irregular edge samples, identical in reverse for adjacent tiles. Feed these samples into both neighboring mesh builders; the existing chippedSlab generator does not yet consume them. Surface ribbons are visual cracks, not structural cuts. Debris descriptors require mesh instancing and optional collision integration. Next: triangulate shared-edge slab polygons and cut actual fracture grooves, then integrate into games.

## v2.3 — volumetric grooves
Use `scripts/volume-crack.mjs` for a closed concrete slab with actual recessed zigzag geometry, variable width and depth, irregular perimeter and flat face normals. Use the same indexed mesh for static triangle collision. Enable castShadow and receiveShadow on the rendered mesh. This is a single through-going groove, not yet a branching volumetric fracture; preserve the previous branching overlay generator separately. Next: branching recessed fracture topology and chipped groove lips, with debris and material differentiation.

## v2.4 — branching volumetric fracture
Use `scripts/branch-crack.mjs`: deterministic closed heightfield mesh with tapering branches, irregular chipped lips and steel bars crossing the main groove. Use rough concrete and rusty steel materials. Collision mesh uses the same slab triangles; steel is decorative. Resolution 128 is a near-field default, not a mobile budget guarantee; reduce or cache for distant slabs. No perfectly straight visible contours. Next: detached fracture debris and material-specific weathering. Preserve all prior modules.

## v2.5 — Debris and material weathering
Use `scripts/debris.mjs`: `debrisField(THREE, options, material)` creates seeded irregular fragments; call update(dt) in seconds and dispose on chunk unload. Ground callback provides terrain height in group coordinates. This is lightweight gravity/bounce simulation, not rigid-body mutual collision; use Rapier for interactive solid debris. `weatherGeometry` adds deterministic vertex colors for concrete staining and steel oxidation; use a material with vertexColors enabled. Fine rust requires sufficiently subdivided geometry. Preserve original meshes and prior modules. Next: pooled instanced debris and physically based rust/roughness maps. Continue accumulating reusable algorithms and references in this skill.

## v2.6 — PBR and settled rubble
Use scripts/pbr-instancing.mjs: weatherMaterial generates shared tileable albedo, roughness, metalness and bump maps; instancedRubble uses eight geometry variants and at most eight mesh batches for settled debris. Keep active falling debris in debris.mjs; settled rubble is visual only unless separate collision proxies are supplied. Dispose owned maps and meshes; preserve shared material ownership. Next: spatial chunks and distance LOD, then transfer sleeping debris into instance pools.

## v2.7 — Atlas Lithium streaming
Use scripts/chunk-lod.mjs rubbleStreamer with shared material, deterministic world-cell seeds, three density LODs, hysteresis, nearest-first bounded rebuilds and disposal outside the active radius. Only near debris casts shadows. Ground callback receives world coordinates. Use debrisPairs for spatial broad phase of active debris; narrow phase and sleeping remain caller responsibilities. No claim of measured FPS or game integration. Next: persistent damage across streaming, sleeping and narrow-phase collision, then mobile profiling.

## v2.8 — persistent rubble physics
Use scripts/persistent-physics.mjs with initialized Rapier JS and an existing world. Stable unique IDs must survive chunk unload. Supply world-space meshes and local convex hull vertices; sphere fallback is approximate. Register static terrain colliders in the same world. Rapier handles mutual contacts, friction, CCD, sleep and wake. Call save on checkpoints and before unload; storage can be localStorage or a compatible adapter. If the game already steps its world, call sync only, never update as well. Preserve previous modules. Next: integrate static damaged slab colliders and streaming lifecycle, then visual demo. Runtime integration and performance remain unverified.

## v2.9 Structural World
Use scripts/structural-world.mjs to register road slabs, walls and rotated structural panels as fixed Rapier triangle colliders from the actual rendered mesh, including reinforcement. Use persistentRubble for dynamic fragments. Scene root must have identity transform; one physics step owner only. Remove colliders together with geometry on chunk unload. Never use fixed trimesh for moving fragments. Preserve prior modules. Next: transactional fracture replacement and fragment spawning.

## v3.0 Impact Fracture
Use scripts/impact-fracture.mjs with structuralWorld. Register panels, call hit(id, positiveImpulse, worldPoint) after the physics step, then sync each frame. Accumulated impulse triggers replacement with nine seeded irregular convex fragments. Stage all bodies before removing the original; rollback on staging failure. Cap active fragments. This is approximate panel breakup, not exact volume-conserving fracture; reinforcement is removed with the original. Collision event routing and persistent fragment storage require integration. Next: actual mesh partitioning and retained reinforcement. Preserve all prior modules.

## v3.1 — Partition Fracture
Use `scripts/partition-fracture.mjs` with `branchedSlab` to partition its original triangulated heightfield into closed patches without deleting volume. `partitionMeshes` separates selected IDs while keeping the remainder fixed; returns original steel descriptors unchanged for the host to preserve. Cuts follow existing grid edges; irregular fracture paths, physical steel constraints, and automatic Rapier body replacement remain future work. Do not claim arbitrary mesh fracture support. Preserve all prior modules.


## v3.2 — Irregular partition
Use scripts/irregular-partition.mjs: irregularPartition(data,{count,seed}) preserves original heightfield cells, creates closed connected fragments and shared-edge adjacency. bentBar generates curved steel geometry; connectFragments creates Rapier spherical joints with caller-provided local anchors. Grid resolution limits cut detail; steel deformation is visual, not a stress simulation. Next: stress-driven joint breakage and steel collider synchronization.


## v3.3 Breakable links
Use scripts/breakable-links.mjs after fixed physics steps. Prefer measured joint force via callback; fallback estimates force from anchor separation, not actual solver impulse. Accumulate fatigue, remove failed joints, wake bodies. bendRebar retains plastic visual offset; rebuild bar geometry as needed. Next: structural support graph and load redistribution.


## v3.4 — Support Graph
Use scripts/support-graph.mjs for gravity load redistribution by relative stiffness, progressive overload failure and release of unsupported fragments. Connect onBreak to removal of Rapier joints and onRelease to conversion of anchored fragments to dynamic bodies. Recompute after structural changes. Directed descending support graph only; no bending moments, lateral load or finite-element solver. Preserve all earlier modules. Next: lateral loads and torque.


## v3.5 Spatial Wrench Solver
Use scripts/spatial-wrench.mjs for lateral forces, bending and torsion, combined capacity and cascading support failure. Inputs in SI units; callbacks connect to Rapier. Deflection is an approximate elastic indicator, not FEM. Next: cyclic fatigue and dynamic load coupling.

## v3.6 Dynamic fatigue
Use scripts/dynamic-fatigue.mjs at fixed physics steps. Supply acceleration and external forces; scalar turning-point half-cycle damage reduces capacities and triggers support redistribution. Route callbacks to Rapier. Approximate scalar fatigue, not signed multiaxial rainflow or FEM; no automatic vibration extraction. Next: signed stress cycles and calibrated material curves. Preserve all earlier modules.

## v3.7 Material Fatigue
Use scripts/material-fatigue.mjs as an alternative to dynamic-fatigue.mjs, not simultaneously. Assign each support link material concrete, steel, stone or wood. Fixed timestep, moisture 0–1, forces in SI. Distinct illustrative fatigue thresholds, cycle curves, creep and moisture weakening. Snapshot exposes damage for visual cracks and wear; rendering and restore integration remain pending. Not calibrated structural engineering. Next: material-specific visual damage progression.

## v3.8 Material Damage Visual
Use `scripts/material-damage-visual.mjs` with a Three.js standard/physical single-material mesh. Register visual controllers by fatigue link ID; call syncDamageVisuals(fatigue.snapshot(), controllers) after each simulation update. Concrete and stone receive irregular dark crack networks, steel rust-colored wear, wood elongated dark fissures; damage controls coverage and roughness. Seed per object. Dispose on chunk unload. Shader overlay only: no actual displacement or new collision geometry; use fracture modules for structural separation. Next: material-specific volumetric chips, wood splinters and steel bending linked to actual fracture state. Preserve all earlier modules.

## v3.9 Material Geometry Damage
Use materialGeometryDamage for localized stone/concrete depressions, longitudinal wood grooves and steel dents. Requires sufficiently tessellated closed meshes. Wood grain follows local Y. Preserve source geometry; rebuild physical colliders atomically after deformation. This is surface displacement, not topological splitting. Avoid self-intersections and use welded normals at seams. Next: true wood splitting and detached chips.

## v4.0 Material Split
Use scripts/material-split.mjs splitStock(THREE, options) for two closed procedural stock fragments sharing a jagged cut surface. Wood uses longitudinal grain along Y; stone uses stronger cross-grain variation. Preserve transforms; replace parent only after fragment creation. This is stock geometry only, not arbitrary mesh clipping. Next: local wedge chips and Rapier body integration.

## v4.1 Local Corner Chip
Use scripts/local-chip.mjs cornerChip and spawnChip with Three.js and initialized Rapier. Complementary convex stock fragments share a planar cut. Fixed base by default, dynamic detached chip; sync after physics step. Caller owns parent replacement and chunk lifecycle. Full-height corner wedge only; arbitrary meshes and jagged local cuts pending. Next: bounded three-dimensional corner chips with irregular fracture faces.


## v4.2 Ragged Fracture
Use `scripts/ragged-chip.mjs` for complementary jagged corner fragments with configurable depth and seeded roughness. Dynamic concave collision decomposition remains pending; do not substitute exact convex collision claims.

## v4.3 Mesh components and collision
Use scripts/mesh-components.mjs to extract edge-connected triangle islands with tolerance welding. Static colliders use triangle meshes; dynamic colliders use convex hull approximations. This does not cut connected meshes or preserve UVs/material groups. Use only on derived collision geometry; preserve original render assets. Apply world scale before building colliders.

## v4.4 Ragged Mesh Cutting
Use scripts/ragged-cut.mjs to clip triangulated meshes against a seeded irregular field. Preserve exterior positions and interpolated UVs; return matching seam segments. Subdivide coarse meshes first. Outputs are open shells: do not use as closed rigid fragments until capped and validated. Material groups and skinning are not preserved.

## v4.5 Closed fracture caps
Use scripts/capped-cut.mjs cappedCut(THREE, geometry, options). Simple disjoint closed seam loops only; rejects nested loops and ambiguous topology. Opposite cap winding, shared boundary, planar projected UV and separate interior material group. Requires closed oriented input. Validate manifoldness before physics; arbitrary holes and self-intersections unsupported. Previous modules retained.


## v4.6 — Hollow Fracture
Использовать hollowCut из scripts/hollow-cut.mjs для вложенных непересекающихся контуров. Чётная глубина — материал, нечётная — полость. Сохранять совпадающие поверхности разлома. Отклонять вырожденные контуры; не применять к самопересекающимся проекциям.

## v4.7 — обязательный проход по игре без ровных элементов
Требование из текущего чата: видимые элементы мира не должны выглядеть нарисованными линейкой. Сначала просмотреть весь код сцены, включая сжатые встроенные скрипты и процедурные текстуры, затем проверить игровой ракурс. Поискать `PlaneGeometry`, `BoxGeometry`, `fillRect`, `strokeRect`, прямоугольные полигоны, параллельные стыки, равные интервалы, геометрически правильные знаки, балки, крыши, обочины и повторяющиеся маски. Сканер `scripts/scan-html-game.py` извлекает и размечает такие места в автономном HTML; его совпадения — кандидаты для осмотра, а не автоматическое доказательство дефекта. `scripts/road-surface.mjs` генерирует рваные контуры асфальта, ям и болот и вычисляет смещение обочины. `scripts/organic-batch-tile.mjs` возвращает функцию для пакетного рендера сколотой плиты с трещинами; передавать `tri`, `quadB` и seed игры.

В каждом объекте окружения дать хотя бы одну видимую, причинно обоснованную неправильность: контур, посадка, высота, угол, повреждение или материал. У массивных форм разрывать силуэт; микротрещины текстуры не исправляют идеально прямой внешний край. Использовать мировые координаты и общий seed для стыков соседних плит. Не добавлять независимый шум в каждую вершину, не превращать дорогу в полосу помех, не менять положение колесных контактов ради декора. Размеры рабочих коллайдеров и доступность прохода остаются согласованными с измененной геометрией. Текст, показатели и зоны касания интерфейса сохраняют читаемость и рабочую площадь; декоративные рамки могут быть потертыми и несимметричными.

### Проверка идей из чата и конкретные формы
- Бетонные плиты: слегка разные размеры, сдвиг/перекос и проседание, сколотые углы, отбитые боковые губы, трещины с ответвлениями, обнаженный щебень, грязный шов, местами мох или корень. Швы соседей согласованы по общим мировым границам, трещины исходят из скола или нагрузки; отдельные плиты остаются проезжими.
- Асфальт: рваная линия старого покрытия и заплат, выбитые кромки, агрегат, смола, колея, выбоины, гравийная осыпь и локальные ремонты разных возрастов. Ни квадратный «остров» с цветами, ни прямоугольная заплатка на дорожной текстуре не годятся.
- Яма: неправильный несимметричный край, отслоение слоев асфальта, раскрытый грунт, сколы, расходящиеся от кромки разветвленные трещины, щебень и вода в нижней части. Геометрия ямы и зона контакта колеса должны совпадать.
- Болото: неровная граница воды, грунта, растений и вязкой грязи; продавленная машиной колея, темная глубокая сердцевина, поднятые влажные берега, взвесь и островки растительности. Не рисовать квадратную лужу или прямоугольную маску; глубина и увязание должны соответствовать визуальному месту.
- Строения и реквизит: просевшие фундаменты, слегка уводящие стены, местами выбитые углы, кривые карнизы, поврежденные швы кровли, рваные пятна, перекошенные таблички, погнутые стойки и занозистые барьеры. Крепления, протечки и ржавчина располагаются причинно; мелкие детали редеют с расстоянием.
- Лес и поле: асимметричные кроны, сломанные ветки, неодинаковые пучки травы, листья с поврежденным краем, затоптанные участки, корни под покрытием; редкие группы и просветы вместо регулярного ковра.
- Движение и погода: независимые фазы листвы/мусора, локальная влажность, потеки вдоль гравитации, скопления грязи во впадинах; не шевелить твердые опоры случайным шумом каждый кадр.

### Адаптер для «Бул16»
Исходный автономный HTML хранит исходник игры в `script#code-ru` как base64 + raw DEFLATE. Править распакованный код и упаковывать обратно через `scripts/repack-html.py`, сохраняя все остальные встроенные ресурсы. `fcChapter.tile` создает городские плиты; `curveGeometry` и последний `updateRoad` рисуют внешний край дороги; `bc23ForkSkins` рисует развилки; `roadCanvas` — текстурные заплаты; `fcChapter.box` и кровельные `bc27Paint` — дома; `makeLandmark` — знаки и станции; `pgBlocks` — заграждения. Уже имеющиеся `bcPotholeMesh`, `bcBogGeometry`, `bcPuddles` и `asphaltFragment` имеют неправильный контур: сохранять их, сверять контакт с машиной и усиливать только при заметной регулярности. Не заменять исходные графику и анимацию целиком.

Реализованная в приложенном `Bullet_Car_Organic_v16.html` обработка: щербатый контур каждой клетки города, наклон и толщинные сколы части плит, разветвленные трещины, грязь и заполнитель, неровные кромки дороги/развилок, рваные асфальтовые заплаты, деформированные кровли/стены, потертые знаки и деревянные заграждения. Визуальные мелкие сколы не меняют исходные зоны проезда. Интерактивное отделение фрагментов плиты и постоянная физическая деформация при ударе здесь не подключены; использовать соответствующие модули v2–v4 только вместе с реальной синхронизацией коллизий.

## v4.8 — coded environment details
`scripts/environment-detail.mjs` implements deterministic material history for concrete, stone, metal and wood; vegetation intrusion into damp joints; dented panels; localized debris; and irregular roof wear. Connect generated arrays to the host geometry/material system. These are visual generators, not automatically installed in every game. `scripts/road-surface.mjs` supplies patches, potholes, swamp banks and shoulders; `scripts/organic-batch-tile.mjs` supplies slabs. Preserve collision footprints and seed stability.

## v4.9 — motion, scene pass, collider integration
`scripts/living-wear.mjs`: deterministic wind motion, wetness/fatigue progression and gravity-oriented stains. `scripts/scene-pass.mjs`: opt-in, reversible seeded mesh wear over an existing Three.js subtree. Filter functional moving parts and gameplay silhouettes with `select`; the pass does not update collisions. `scripts/collision-sync.mjs`: staged Rapier static triangle collider replacement using matching geometry in identity world space; caller must handle transformed geometry, ownership and stepping. Never claim these adapters are active in a game merely because present in this package.

Coverage accounting: executable code now exists for fifteen broad mechanisms: geometric distortion, shared seams, chips, surface cracks, volumetric fractures, debris, material aging, asphalt, potholes, swamp boundaries, roof damage, vegetation intrusion, correlated motion, scene-wide visual pass, and static collision replacement. Individual enumerated microdetails remain specifications unless a matching generator or game adapter actually renders them. The scan script locates candidates but does not repair them automatically.
