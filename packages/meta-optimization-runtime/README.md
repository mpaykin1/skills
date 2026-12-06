# META Optimization Runtime 0.1.0

ES modules, WebGL2, optional existing Three.js renderer. No automatic source model replacement or changes to game mechanics. Use named exports independently or through OptimizationRuntime. Source: ASCII_OPTIMIZATION_RULES.md (30 rules, 2026-12-06).

- Quality + FrameLoop + FrameMetrics: 26–30. Fixed simulation timestep, mobile glyph 3.6 CSS px / desktop 3.0, DPR <= 2, 30/60 FPS targets, full frame, hidden tab pause. Use `quality.cell` when building stable world-space glyph meshes, preserving original look. Real-device publication gate remains external.
- ResourceCache + ThreeBatches + DirtyTexture + atlasRGBA + packRGBA: 1–5. Load shared geometry once, partition instancing by chunk/material/geometry, use dirty updates, atlases with edge padding. DirtyTexture uses raw GL; do not mutate Three.js-owned textures through it. Use a dedicated GL pass or restore renderer state with resetState. Texture atlas inputs must share colorspace, sampler and mip policy.
- materialGLSL + terrainMaterialMap + coastField + stableGlyphGLSL: 6, 8–10. Use GLSL ES 3.00, highp float/int for world/depth/glyph positions, mediump only for validated color math. Supply a halo around chunks and correct UV coordinates, preserve terrain geometry and physics. The continuous coast field avoids rectangular tile coastlines; does not mathematically forbid all near-right angles.
- SpatialGrid + chooseLOD + makeFrustum + OcclusionQueries + ChunkStream + OptimizationRuntime.collect + makeBillboard: 7, 11–18. Register world bounds; update moving bounds. `collect` returns opaque front-to-back and transparent back-to-front lists on the runtime. Use approved LOD meshes, original asset-derived multi-view impostor atlases and their depth-aware shader; `makeBillboard` selects the view, not a full impostor baker. Keep critical characters at original detail. Occlusion requires valid opaque depth, conservative enclosing proxies, and a revision that changes with camera/projection/occluders; never skip gameplay simulation. Use a fog distance only if fog is fully opaque there. ChunkStream preloads and releases chunks; callback must detach GPU objects on disposal and release shared resource handles.
- FrameLayers + LayerCache + makeLayerTarget + Pool + setBakedLighting: 17, 19–23. Supply actual render-target passes and a full-frame composition function. Horizon/background keys must include camera projection, relevant position/orientation, lighting, depth and scene revisions. Reproject only when valid; backgroundSafe defaults false. Glow scale is adaptive; the supplied glow callback must perform the downsample/upsample pass. Baked lightmaps are asset inputs, not synthesized by this module. Keep dynamic light events.
- SimulationWorker: 24. Supply trusted deterministic standalone step function source, synchronous fallback and snapshot application callback. One outstanding request, optional transferable buffers; if submit returns false, queue the fixed step in the game rather than dropping it. Keep authoritative physics contacts and gameplay state consistent. Worker fallback retains input state when transferring.
- quantizePositions/decodePositions + quantizeUV/Normals + compactIndices + configureGLTF: 25. Preserve original models and validate quantization error. UV packing only supports [0,1]. Meshopt decoder and KTX2Loader are optional injected open-source dependencies. Use original Three.js (MIT) https://github.com/mrdoob/three.js and meshoptimizer (MIT) https://github.com/zeux/meshoptimizer ; KTX2Loader uses Basis Universal https://github.com/BinomialLLC/basis_universal (Apache-2.0). No third-party source copied or bundled. Use existing project dependency versions and preserve license notices.

```js
import {OptimizationRuntime, FrameLoop} from './index.mjs';
const opt = new OptimizationRuntime({THREE, renderer, scene, fog:250,
  quality:{mobile:matchMedia('(pointer:coarse)').matches}});
const loop = new FrameLoop({quality:opt.quality, simulate:fixedStep,
  moving:isMoving, render:(alpha,q,t)=>{
    opt.frame({camera,width:canvas.clientWidth,height:canvas.clientHeight,
      draw:()=>renderer.render(scene,camera)});
  }});
loop.start();
```

For existing games, replace only the corresponding bottleneck. Adapter functions require engine-specific asset data, camera, shaders, and draw passes. No guarantee of FPS, compression or visual parity without integration and measurement on the actual target game/phone. Never render alternating screen halves or replace approved geometry with primitive stand-ins.

## Verification

Run the regression suite with Node.js 18 or newer:

```sh
node --test packages/meta-optimization-runtime/index.test.mjs
```

Frame metrics report FPS, p95 frame time, and frames over 50 ms within the same rolling sample window. Feed gameplay frame times into the metrics when checking the performance of a game. For the publication check in rule 30, measure a repeatable gameplay route on the target low-end phone. Record the device, viewport, loaded assets, glyph size, frame times, and long frames. Compare the packaged size with the original build using the same compression settings, and review glyph stability and shoreline motion on the device.
