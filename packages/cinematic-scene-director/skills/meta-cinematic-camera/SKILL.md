---
name: meta-cinematic-camera
description: "Автоматический поиск выразительных игровых ракурсов на исходной сцене Three.js: композиция, свет, силуэт, глубина, видимость, плавный безопасный переход. Companion cinematic-scene-director."
---
# META CINEMATIC CAMERA 0.1
Read the parent cinematic-scene-director and meta-pixel-perfect-camera SKILL.md before applying. Preserve the approved geometry, light, animation, gameplay camera authority and user controls. Never replace assets or claim aesthetic heuristics are human ratings.

## Architecture
1. Declare focus samples in world coordinates (head, torso, feet, target, door, architecture), focus weights, occluding meshes, allowed camera region, collision clearance and path validator. Include the actual baseline camera and look target. Use scene-scale distances, aspect, near/far and the original lens type. No fixed world scale.
2. Use camera.mjs: deterministic low-discrepancy azimuth/elevation/distance/FOV search, frustum and multi-point visibility, rule-of-thirds, subject size, then actual low-resolution RGB render scoring (contrast, edge density, clipping, central detail). Pass existing Three.js instance; no network dependency. Refine locally around top candidates, keep baseline if no improvement, yield between candidates; call with frozen scene time or repeat over representative phases. Never score a moving timeline as if it were identical.
3. The search camera is separate; original camera and renderer target are restored. For gameplay the caller MUST provide clearance and swept-path validation using actual collision geometry, including near-plane extent; no gameplay camera application without them. Ray tests alone are not clearance. Respect transparent foliage, semantic occluders and gameplay constraints.
4. Presets: exploration (depth, horizon, routes), boss (hero and danger), portal (silhouette/approach), landscape (foreground/middle/background), horror (negative space and light without hiding necessary cues). Recalibrate weights per scene; camera score is not a universal beauty metric.
5. Before committing a camera transition, validate intermediate path and visibility, keep player input authoritative, use hysteresis and bounded angular speed. Never rerender hundreds of candidates per gameplay frame. Search offline or in a time-budgeted idle task; cache per location, light/weather and aspect. Orthographic and pixel mode must pass through meta-pixel-perfect-camera without changing the simulation camera.
6. Reuse unchanged scene; compare actual baseline/winner RGB, subject masks, depth, gameplay readability and motion. Evaluate both portrait and landscape. Preserve last working camera and reject a change if any hard gate fails.
7. Follow-up implementation order: actual scene adapter and collision sweep -> depth/ID-mask metrics and temporal scoring -> BVH accelerated raycasts -> camera-controls damping -> offline PSO/Nevergrad -> optional aesthetic model (license weights, validate style bias) -> lighting/ASCII/Sprite Stacking/Atlas integration. Each pass ships visible comparison, not a report. No fake installed dependencies.

## Upstream
- https://github.com/gkjohnson/three-mesh-bvh (MIT; optional accelerated raycast adapter, not bundled)
- https://github.com/yomotsu/camera-controls (MIT; optional transition adapter, not bundled)
- https://github.com/robertoranon/Unity-ViewpointComputation (C#/PSO reference, not copied)
- BlenderProc/Nevergrad/OpenCV: offline adapters only, not yet connected.
## Runtime
Import analyzeCamera from ./camera.mjs. Pass THREE, scene, renderer, baseline (PerspectiveCamera), focus (array of world-space Vector3 samples), target (Vector3), occluders, isClear, pathClear, and optional count. Returns ranked candidates and baseline. Apply a candidate only under the existing game controller, with live collision validation. No asset changes. Preview native WebGL is a separate demonstrator, not a validated integration into a game.
