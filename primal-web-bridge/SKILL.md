---
name: primal-web-bridge
description: Browser resource lifetime, frustum culling and hysteretic screen-space LOD for Three.js scenes. Use with Atlas Lithium and Game Style Forge.
---
# Primal Web Bridge
Independent JavaScript implementation inspired by https://github.com/TheGameEngineers/Primal; no C++ or HLSL copied.
Use index.mjs (PrimalBridge), resource-pool.mjs and visibility.mjs together. Inject the project's Three.js instance. Keep gameplay/physics transforms independent of render LOD. Register each chunk's conservative local-space sphere and descending pixel-diameter thresholds; invoke frame after camera movement and before rendering. Acquire shared meshes/materials with pool.acquire; never dispose shared resources from consumers. Remove entries before releasing handles. Collect only after the associated GPU fence or WebGPU queue promise; do not treat animation-frame delay as a fence. Preserve existing renderers and scene modules.
Atlas Lithium: register streamed chunks and preserve collision meshes outside the visibility list.
Game Style Forge: share materials and geometries through the pool.
World Fusion: register/remove render entries during scene transitions; avoid releasing state still in use.
Limits: no native D3D12, GPU occlusion queries, automatic mesh simplification or direct existing-skill integration yet.
