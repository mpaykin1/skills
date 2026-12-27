---
name: meta-doriax-bridge
description: Data-oriented runtime optimization for META Three.js games.
---
# META Doriax Bridge
Source: https://github.com/doriaxengine/doriax (MIT; third-party licenses separate).
Use original JS adapters, not wholesale engine replacement. Keep meta6 read-only.
## Pipeline
Atlas Lithium owns typed-array ECS, stable entity handles, instancing and LOD hysteresis. World Fusion owns chunk lifecycle and persistent IDs. HYBRID owns animation scheduling; never deform original sprites. Precision Guard owns collision and fixed-step simulation. Afterlight owns fog, clustered lighting, GTAO and SSR quality tiers. Preserve visual fidelity and gameplay semantics. Use existing Rapier physics unless a measured Jolt migration is justified. WASM is optional and must beat JS including transfer overhead.
## Runtime
Use runtime.mjs for dense position/velocity storage and fixed-step updates. Map stable handles to render instances externally; remove stale render bindings on despawn. Integrate only in sandbox. No claims of speedup without measurements. Shader graphs, terrain clipmaps, IK and Jolt remain future adapters.
