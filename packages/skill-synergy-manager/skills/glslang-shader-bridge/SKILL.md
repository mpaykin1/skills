---
name: glslang-shader-bridge
description: CPU GLSL ES shader validation before WebGL Lint, Spector and RenderDoc.
---

## Mandatory META CHECKPOINT GUARD v1.2
For project-changing work invoked through this entrypoint, apply the sibling `../meta-checkpoint-guard/SKILL.md` at the outer project boundary: restore before work, save before risk and after each meaningful stage, verify META ASSETS and authorized GitHub persistence, and preserve START_HERE.md and PROGRESS.json. Reuse the caller's already active guard; do not invoke it recursively. Read-only diagnostics do not authorize changes. Retain all existing constraints, quality gates, lease/CAS requirements and automation permissions.
# glslang
Canonical implementation: https://github.com/mpaykin1/skills/tree/db1aade1986c8a2f1e26628b8c5ecfda3313f570/packages/skill-synergy-manager/skills/glslang-shader-bridge
Use signed glslang-tools package; run scripts/validate_shaders.py with manifest of actual complete preprocessed vertex/fragment pairs, explicit ESSL 100 or 300 es. Never add fabricated stubs or use SPIR-V flags for WebGL validation. CPU syntax/link pass does not prove WebGL compatibility or visual quality. Preserve exact variants and source. Route errors to Forge and Fusion, then run WebGL Lint, Spector and uninstrumented browser separately. Do not modify original assets or physics.
