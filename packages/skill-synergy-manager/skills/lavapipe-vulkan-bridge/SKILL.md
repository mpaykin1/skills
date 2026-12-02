---
name: lavapipe-vulkan-bridge
description: CPU-only Vulkan graphics via Mesa Lavapipe with glslang and SPIR-V validation, complementary to llvmpipe and browser diagnostics.
---

## Mandatory META CHECKPOINT GUARD v1.2
For project-changing work invoked through this entrypoint, apply the sibling `../meta-checkpoint-guard/SKILL.md` at the outer project boundary: restore before work, save before risk and after each meaningful stage, verify META ASSETS and authorized GitHub persistence, and preserve START_HERE.md and PROGRESS.json. Reuse the caller's already active guard; do not invoke it recursively. Read-only diagnostics do not authorize changes. Retain all existing constraints, quality gates, lease/CAS requirements and automation permissions.
# CPU Vulkan: shared execution route
Canonical pinned implementation: https://github.com/mpaykin1/skills/tree/2b30e4b58b6529f1fc668adc87f58ef8dd68e838/packages/skill-synergy-manager/skills/lavapipe-vulkan-bridge
Use signed Ubuntu packages mesa-vulkan-drivers, libvulkan-dev, glslang-tools, spirv-tools and gcc in a disposable CPU worker. Run scripts/run_cpu_vulkan.sh from the canonical directory. It selects the Lavapipe ICD and requires a CPU Vulkan device; compiles and validates native SPIR-V, draws a triangle and checks center and background pixel colors. This is a technical fixture, not proof of game/engine rendering. No runtime claim until actual run succeeds.
- glslang ESSL -> WebGL Lint -> Spector -> uninstrumented browser; desktop OpenGL -> llvmpipe; Vulkan GLSL -> glslang -V -> spirv-val -> Lavapipe. These are separate paths, never conflate CPU render with phone GPU FPS. RenderDoc only for compatible native captures.
- Godot: use exact native version and original scene on a copy. Forward+/Mobile only if real capabilities and scene output verified. Web export stays Compatibility. Headless dummy renderer is not a visual pass.
- Blender: Cycles CPU for offline asset rendering. Vulkan viewport only if supported by actual version/device; no claim of universal support. Preserve approved RGBA, GLB, rig, pose atlases, camera, source materials and animations. GIMP/Sprite Stacking handle derived textures, Forge handles shaders and lights, Nexus routes fixes to the matching skill. No instrumentation in release, no new physics or protected meta6 edits. Preserve existing visual and animated-world guards.
