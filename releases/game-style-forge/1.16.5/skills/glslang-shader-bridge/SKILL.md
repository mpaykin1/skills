---
name: glslang-shader-bridge
description: CPU GLSL ES shader validation before WebGL Lint, Spector and RenderDoc.
---
# glslang
Canonical implementation: https://github.com/mpaykin1/skills/tree/db1aade1986c8a2f1e26628b8c5ecfda3313f570/packages/skill-synergy-manager/skills/glslang-shader-bridge
Use signed glslang-tools package; run scripts/validate_shaders.py with manifest of actual complete preprocessed vertex/fragment pairs, explicit ESSL 100 or 300 es. Never add fabricated stubs or use SPIR-V flags for WebGL validation. CPU syntax/link pass does not prove WebGL compatibility or visual quality. Preserve exact variants and source. Route errors to Forge and Fusion, then run WebGL Lint, Spector and uninstrumented browser separately. Do not modify original assets or physics.
