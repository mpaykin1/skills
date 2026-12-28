---
name: meta-yoru-integration
description: Route reference-driven game asset production through Yoru workflows and META quality gates.
---
# META integration
Upstream: https://github.com/yorusd1/yoruskills
Registry: https://skillvault.md/docs/getting-started
This is a routing specification, not an installed upstream runtime.
## Pipeline
1. Resolve existing approved source models before generating new geometry. Preserve originals.
2. Check per-folder upstream license and dependencies before copying or executing anything. Preserve attribution; exclude incompatible material from redistribution.
3. Route in priority order: monsters (character/creature, reference modeling), characters (rigging, keyframe coach), castles and houses (environment artist, object anatomy), mechanisms (reference modeling), trees (low-poly tree), lanterns (reference modeling), vehicles (vehicle).
4. Produce parameterized variants from approved source meshes; preserve anatomy, rig, UVs, material identity and contact points. Never substitute primitive placeholders.
5. Route animation through Hero Animator and solid-motion-guard; use video-to-editable-animation where compatible. Preserve root motion and weapon/foot contacts.
6. Route environment through organic irregularity and Afterlight; VFX through Game Style Forge. Unreal effects require explicit adaptation to Three.js/GLSL, not direct import.
7. Export glTF; route through Atlas Lithium for mesh/texture compression, LOD and animation optimization. Compare appearance and motion against original; reject regressions beyond project tolerance.
8. META FINISH integrates approved assets in sandbox only; production meta6 remains unchanged.
9. Package original META skills for Codex/Claude with dependency declarations and license notices; Skill Vault publication requires account authorization and redistribution clearance.
## Status
Routing specification only. Upstream code import, adapters, runtime validation and marketplace publication remain pending.
