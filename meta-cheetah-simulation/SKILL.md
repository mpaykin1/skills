---
name: meta-cheetah-simulation
description: Integrate deterministic ECS simulation with META games, prioritizing Three.js and WASM.
---
# META Cheetah Simulation
Upstream: https://github.com/PurrNet/Cheetah (MIT; bundled dependencies retain licenses).
Web integration: https://github.com/PurrNet/Cheetah-Web
Agent instructions: https://purrnet.dev/api/mcp?engine=three-js

## Integration contract
Keep rendering, audio, animation assets and UI in the existing engine. Simulation owns entity IDs, fixed ticks, input commands, seeded randomness, authoritative transforms and collision state. Never let render interpolation mutate simulation.
Use a sandbox branch and preserve original game assets. Pin upstream commit and dependency licenses before importing. Read upstream engine-specific instructions before using any API.
## Order
1. META FINISH: choose a single existing scene and capture baseline CPU time, memory and visual quality.
2. Atlas Lithium: evaluate ECS scheduling and WASM; use single-thread fallback when cross-origin isolation is unavailable. Do not assume WASM reduces file size.
3. Precision Guard: migrate collision and movement as a coherent subsystem; avoid dual physics authority.
4. World Fusion: serialize tick, seed, entity state and pending commands; restore atomically.
5. Living Engine / Hero Animator: interpolate render transforms; deduplicate animation and audio events after rollback.
6. World Server: add server authority, input prediction and reconciliation only where multiplayer is required.
7. Bullet Car: pilot vehicle movement and monster contact; preserve controls and visuals.
## Acceptance
No claimed performance improvement without measurements. Compare state hashes under identical inputs, verify replay and rollback, mobile fallback, collision continuity, asset fidelity and no duplicate side effects. Keep previous runtime selectable until parity is established.
## Status
Architecture only. Upstream runtime not yet imported, built or validated. No existing skill or game has been modified by this file.
