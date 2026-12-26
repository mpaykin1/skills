---
name: meta-astraforge-integration
description: Coordinate asset generation, rigging, optimization and independent review for META games.
---
# META AstraForge integration
Sources: https://github.com/Snodrod/AstraForge (MIT source v0.3.0); https://github.com/up2itnow0822/AstraForge-the-App (MIT alpha).
Use META FINISH first. Work in sandbox; never modify meta6. Pin upstream revisions and verify licenses per dependency and model before redistribution. Do not assume newer AstraForge features exist in v0.3.0.
## Pipeline
1. Model Forge: generate reference views and geometry using an available licensed backend. Preserve original asset and provenance.
2. Hero Animator: rig and animate independently; enforce solid-motion-guard, foot contact and weapon attachment. Local AstraForge does not provide neural autorig or IK.
3. Atlas Lithium: optimize GLB, textures and LOD while preserving silhouette, skeleton and animation.
4. Game Style Forge: integrate materials, lighting, effects and gameplay.
5. Precision Guard: verify collision and gameplay coherence.
6. META FINISH: accept only validated output; publish approved assets and metadata to shared GitHub library.
## Consensus roles
Nexus coordinates; Vanguard reviews safety and correctness; Prism reviews gameplay and reference fidelity; Helix reviews architecture; Cipher implements. Reviewers must return independent findings; unresolved blockers prevent promotion. Never claim actual independent agents ran unless they did.
## Execution
Use the accompanying pipeline.mjs with real backend adapters. No simulated success. Keep source models immutable. No automatic main-branch promotion.
