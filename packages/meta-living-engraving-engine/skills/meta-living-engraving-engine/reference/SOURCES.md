# Источники, разрешения и кандидаты
## Эталон исследования
Eldermere, публичная официальная страница https://patch.gg/games/blendi/eldermere . Своё чтение/ремикс внутри Patch предусмотрены правилами https://patch.gg/terms; перенос чужой работы или remix за пределы Patch требует согласия автора. Публичный исходник не означает MIT. Не скачивать полную копию для нашего независимого проекта; не извлекать закрытые материалы, не переносить код/модели/звуки/сюжет/уникальную архитектуру. В опубликованном исходнике автор отмечает three missing private files; не восстанавливать их путём извлечения из игры. Лицензии сторонних компонентов сохраняются. Для собственного проекта — официальный https://docs.patch.gg/quickstart и https://docs.patch.gg/cli; аккаунт и доступ к нему проверяются отдельно. 
## Независимые инструменты
Только Three.js в прототипе v0.1 применяется фактически; все остальные ниже — проверяемые кандидаты для следующих этапов. Проверить точный commit, LICENSE, NOTICE и отдельные права на примеры/текстуры/данные до копирования; public visibility не лицензия. Никаких необязательных сетевых зависимостей в автономном HTML.
- Three.js, MIT: https://github.com/mrdoob/three.js — геометрия, камера, материалы, WebGL. Точная используемая сборка r160, внешний vendor поставляется локально с лицензией. V0.1 оригинальный ShaderMaterial, не код Eldermere.
- Sketchy (MIT согласно README): https://github.com/otdavies/sketchy — устойчивые штрихи при масштабе, карандашный контур; кандидат G03/G05.
- Spite Sketch (MIT-код, сторонние примеры/текстуры отдельно): https://github.com/spite/sketch — перекрёстная штриховка и гравюра; профиль G04, проверить Safari и бюджет.
- Postprocessing: https://github.com/pmndrs/postprocessing — композитор; G05/G07, не тащить целую библиотеку, если независимый проход дешевле.
- N8AO: https://github.com/N8python/n8ao — контактные тени AO, измерить пользу против лёгкого аналога.
- Takram Three Geospatial Atmosphere: https://github.com/takram-design-engineering/three-geospatial — атмосферное рассеяние, проверить WebGL совместимость и версию; G08.
- FastNoiseLite: https://github.com/Auburn/FastNoiseLite — генерация шумов; W01/W05/W07.
- EZ-Tree MIT: https://github.com/dgreenheck/ez-tree — процедурная лесная геометрия и LOD, проверить Three peer version, совместимость; W05.
- Rapier: https://github.com/dimforge/rapier — физика, JavaScript bindings, WASM offline; M08.
- Ozz Animation MIT: https://github.com/guillaumeblanc/ozz-animation — скелетная анимация C++ runtime/toolset, только через реальный совместимый build или CPU-проверку; M03.
- Acorn MIT: https://github.com/acornjs/acorn — AST доступного разрешённого исходника, статический анализ.
- Madge: https://github.com/pahen/madge — граф импортов в разрешённых проектах.
- Spector.js: https://github.com/BabylonJS/Spector.js — диагностика собственного WebGL, shader/texture/drawcall. Не использовать для извлечения закрытых ассетов.
- meshoptimizer: https://github.com/zeux/meshoptimizer — geometry/compression; Q04.
- glTF Transform: https://gltf-transform.dev/cli — inspect, сжатие разрешённых 3D-моделей, материалов, анимаций; Q04.
- Playwright: https://playwright.dev/docs/test-snapshots — реальные browser tests, screenshot diff и ориентации; Q02/Q07.
## Связь с существующими META
META Clean Room Engine — происхождение; Cross-Skill Orchestrator — порядок; Code-to-Reference Benchmark — рубрика и evidence; Hand-Drawn Engine — совместимый адаптер; Organic Irregularity и Living Architecture — среда; Texture Integrity — материалы; Animation Quality и Hero Animator — позы; FINISH + Atlas Lithium — optimization; Game Repair/Precision Guard — runtime ошибки; META Skill Sync Everywhere — guarded releases. Каждый вызывается по применимости, реально выполняется или обозначается недоступным. 

## W02 geometry and future high-detail input
The W02 tower, masonry, measured apertures and roof are independently authored procedural code. Exact full-attribute indexing is original, using only the existing Three.js vendor. No external mesh or texture is embedded. Image-to-3D tools such as TRELLIS may complement author-generated multi-view references; do not confuse a generated GLB with accepted game art. Verify upstream model/code and output licenses, true rear/top detail, texture quality, geometry topology, collision masks, authored animation, and exact offline transport before admission. Preserve the high-resolution original model; use an independently validated LOD/material pipeline rather than replacing the original target with a primitive. Keep private dataset/notebook references out of public source.

## W02B independent procedural building assets
The original building grammar and GLB exporter are independent authored code. They do not call TRELLIS or load a generated shrine, external textures or any outside game models. Design traits considered: genuine stone courses, blind/through apertures, slate profiles, asymmetric annex/turret, metal and wood trim; these are general architectural ideas. High/low and material semantics remain reusable in our authorized procedural world; original reference, mesh, generated binaries and rendered images are private, not public source. Exported GLB uses vertex colors and scalar standard PBR, not externally baked texture maps.

## W02C original compositional grammar
The additional tower pairs, open galleries, corner buildings and ruins are independently authored geometry from spatial grammar and general construction principles. Reused only the prior owner-authored Four-family Forge and existing authorized Three.js vendor. No external neural/model assets. Source-only GitHub; private original GLB and real rendered evidence retained separately.

## W02D owner visual correction and procedural PBR maps
All corrected building geometry, wood beams, doors, iron grilles and the replacement weathered abbey are independently authored procedural construction. The old owner-rejected bare shell is an archived regression negative only. Original deterministic wood grain, masonry/roof microvariations, metal oxidation and moss maps are generated by the local authored PNG encoder from mathematical noise; no external texture/images or protected models. The standard GLB carries original embedded baseColor, normal and metallic-roughness PNG textures and UVs, with actual material connections. Texture output should be inspected in an independent Blender import; this is not a claim of photographic PBR parity.


## Existing motion sources — conditional donor route
Owner-provided Winter Noir combat demo names Mesh2Motion/Quaternius CC0. Official license sources: https://github.com/Mesh2Motion/mesh2motion-assets/blob/main/CC0-packs/Quaternius/License.txt ; https://quaternius.com/packs/universalanimationlibrary.html ; https://github.com/Mesh2Motion/mesh2motion-app/blob/main/LICENSE-CC0.MD . Exact donor track provenance and licensing must be checked per file/asset. No private donor data or third-party movement payload is included here. Existing owner assets first, open motion library second; no invented fallback.


### Titan Forge source-only v0.1.9
Original local procedural mesh/material generator and demo source templates: no external model/image source. Previous original TRELLIS model is archival visual reference only. Existing licensed CC0 1.0 Mesh2Motion donor pinned commit https://github.com/Mesh2Motion/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets ; exact private archive retained. MIT meshoptimizer v0.25.0 native encode/decode and Google Draco Apache-2.0 JS; Three.js MIT and fflate MIT authorized local runtime dependencies, no binaries/vendor or private donor/HTML payload in public source. Native Blender/Khronos actual verification. No copied game art or homemade body motion.

### Original Violet Canopy Forge W05-GPU
Author-generated parametric tube meshes, deterministic transforms, original materials/lights/volume, no third-party game resources or textures. Official Blender 4.3.2 was executed with CUDA Cycles on two Tesla T4, CPU disabled. Official binary: https://download.blender.org/release/Blender4.3/blender-4.3.2-linux-x64.tar.xz (GPL distribution, not vendored here); existing local Three.js r160 (MIT) and fflate 0.8.2 (MIT) are required authorized external inputs for the offline builder, not included in this source-only mirror. Notebook contains original code, no external visual reference, pictures, music, raw models or binary assets. User reference served solely as general artistic direction, no frame or scene reconstructed.

### W06 original unified overgrown world
Reuses the original approved procedural architecture export, three original procedural titan meshes/atlas and original independent CUDA-generated canopy geometry from this skill. New source-only scene, foliage, terrain, collision and variant pipeline. No closed game assets/reference frame/music/video, raw mesh or HTML here. CPU Blender Cycles render; Intel OIDN 2.3.3 official GitHub release Apache-2.0 actually used for clean candidate images, raw CPU frames retained privately; two interrupted CUDA attempts are not accepted results. Three.js r160 MIT and fflate 0.8.2 MIT, authorized existing Draco decoder (Apache 2.0); no vendor binaries or user assets in this source snapshot.

### W06-M original terrain geometry
Original seeded heightfield, analytic foliage relief, own mesh prototypes and coordinate-hash materials. No borrowed geometry, terrain photos, music, original video frames or raw private source resources. Native Blender CPU Cycles and official Intel OIDN 2.3.3 CPU, Three.js MIT inherited authorized local input. Public snapshot is source-only; previous exact owner-approved HTMLs and native assets retained privately.

### W07-N original bark + physical root contact response
Own deterministic path-local radial/arclength grain, anisotropic multiscale fissures and differential bump, non-repeated procedural material. Contact mask uses actual authorized, self-generated accepted trunk/root/stone paths and elevation-gated terrain, no copied visual source or imagery. Original CPU Blender Cycles dielectric PBR and optional explicit paired inspection lamp (not installed in gameplay scene), Intel OIDN 2.3.3 CPU actual. Three.js existing MIT authorized source, no third party picture, model, binary, HTML, audio or original reference frames in source-only mirror.

### W08-P original closed-solid peeling bark
Independent seeded actual watertight layered bark plate mesh generated locally on the already accepted original path-tube surface and its support triangles; no copied visual assets, reference images or off-platform protected source. Blender actual native BVH, CPU Cycles and Intel OIDN CPU rendered author-generated original scene. Actual WebGL2 locally generated morph mesh with exact UInt16 index narrowing. Public source-only mirror contains recipe and integer accepted triangle indices; private assets, HTMLs, raw model meshes, renders or music are not included.

### W09-Q original subtractive masonry + shared weather atlas
Original approved 8-house procedural geometry only; subtractive stone corner deformation and actual recessed ring/floor, exact source/native triangle validation with copyrighted game assets excluded. One own procedural world-warped atlas, no borrowed texture images. Blender CPU Cycles and official Intel OIDN CPU actual. Native original BYTE_COLOR protected attribute regression detected and corrected by restoring exact unchanged corner source colors and barycentric colors at new eroded geometry; actual paired native render and neutral clay diagnostic explicitly labeled. Browser matched exact visual index gate accepted. Public source-only mirror contains code and summarized geometry proof, never raw private GLB/HTML/BLEND, external reference frames/audio.

### W10-R original roof slate failure geometry
Three structural closed tile failure types, real source/native baseline geometry and protected original substrate. Existing Q shared procedural atlas reused with no extra texture bytes; native original BYTE_COLOR/UV protected. Actual browser and Blender Cycles CPU/Intel OIDN CPU matched macro evidence, not cross-renderer art parity. Public source-only mirror: no raw GLB, HTML, BLEND, reference frames, or audio.

### W11-S original closed iron/brass weather and material distinction
Actual three source metal part wear types, no imported mesh/texture, preserves all former roof/masonry/window/door/timber contracts and all world assets. Q texture shared unchanged, physically varying roughness/metalness and localized oxide/patina. Source normal detail camera corrects an actual side-wall occlusion without changing geometry; 8 exact generated native arrays before/after metadata. Native BYTE_COLOR protected and real CPU/Cycles/OIDN matched iron macro; separate neutral diagnostic of actual inset boss. Native overly warm uniform-metal trial rejected and localized corrosion mask corrected. Source-only repo no private HTML, BLEND, media, owner references or audio.

### W12-T original closed aged timber + physical per-part grain axis
Real split/splinter/knot geometry on allowed original wood parts, exact Q/R/S protected source tuples and unchanged roof substrate. Covariance power iteration from actual solid vertices, independent eigenvector/least-squares metric tests, native CORNER FloatVector exact and original BYTE_COLOR/UV preserved, independently read from saved native scene including unchanged wood corners. Initial actual inverted gatehouse face rejected and orientation fail-closed guard added. Existing Q shared generated atlas, no new texture. Actual browser/native Cycles CPU/Intel OIDN matched door/beam and actual isolated geometry diagnostic. Public source-only mirror excludes private HTML/native/GLB/media/reference/audio.

### W13-U original aperture-resolved window layer
Actual closed thin panes, real folded fabric, interior reveals and native local luminous geometry. Original windows/doors/grilles/timber retained. Real initial deck collision rejected; actual structural bands derived from source deck dimensions. Original native geometry/UV/BYTE_COLOR/woodGrain exact before/after saved file, new float color exact. Native Cycles CPU/OIDN, browser alpha/Fresnel approximation; no external textures, private raw inputs or source/game copy in public mirror.

### W14-V actual aperture visibility and original static exterior depth
Actual source visibility computed from the previously authored W13 window and architecture triangle arrays; no third-party scene, bitmap, or proprietary resource. Exact source geometry preserved, real native CPU BVH independent aperture rays and exterior receiver depth, native Cycles CPU + actual official pinned Intel OIDN 2.3.3 (Apache-2.0), browser shared R8/RG8 source masks and bounded approximate physical response. Only source code and compact measured checks mirrored; private generated depth data, raw images and native/HTML remain private Library.


## W15 exact authorized model and motion source
Original user-authorized procedural titan meshes and accepted Mesh2Motion CC0 donor clips (pinned commit 342da14956893dab0d2a4687588c2ce09f423e01) only. Exact GLB digests: mountain 046bfbf43f5a976221412613a6d46e211375e288a6cdf03f2446d276ca42f975, rootwood 45d81c953d49dd2a1d1da542592d82742f3beb04ef6f8a870e0b2ca343bd3213, foundry 21fccb392f118ee3705b332e593ad958f5d5202601c1bd2c1f3a9c4cae381fda. Original user-authorized Archivist HQ SHA d15a0ae9fe96bbb013a93b77af1527f30cab0e985b0ee20272e37d38f2f1f5f3; official decoder reconstruction SHA4676d5c3b372dcc0b4839bba8bb5c12c92845ac80d68134066db6ddb318b62ce. Asset packs private owner Library only; source-only repository contains integration tools and hashes, no raw/encoded asset payload. No third party game assets or music.


## W16 exact whole-world pack transport
All inputs are exact user-authorized W15 original scene data and existing approved renderer, fflate gzip/Base91 and original procedural source. No external source assets, new decoder, donor or generated model. Reversible byte-plane packing and range-guarded typed attributes only. Optional color-only experiment uses original authorized color textures and measured separate candidate; never changes source normal/metal/roughness/emission or body motion. Binary/HTML/native outputs private Library only; source mirror contains scripts, compact measured receipts and source provenance.
