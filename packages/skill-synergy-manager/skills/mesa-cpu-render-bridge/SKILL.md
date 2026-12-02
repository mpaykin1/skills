---
name: mesa-cpu-render-bridge
description: Verified CPU OpenGL/EGL rendering route for graphics skills using Mesa llvmpipe; no hardware GPU required.
---

## Mandatory META CHECKPOINT GUARD v1.2
For project-changing work invoked through this entrypoint, apply the sibling `../meta-checkpoint-guard/SKILL.md` at the outer project boundary: restore before work, save before risk and after each meaningful stage, verify META ASSETS and authorized GitHub persistence, and preserve START_HERE.md and PROGRESS.json. Reuse the caller's already active guard; do not invoke it recursively. Read-only diagnostics do not authorize changes. Retain all existing constraints, quality gates, lease/CAS requirements and automation permissions.
# Mesa llvmpipe
Official documentation: https://docs.mesa3d.org/drivers/llvmpipe.html
Canonical implementation: https://github.com/mpaykin1/skills/tree/a7342773741f4c2b551ee15e9aac2ed416532d04/packages/skill-synergy-manager/skills/mesa-cpu-render-bridge
Use signed distro Mesa packages in disposable Linux worker and run scripts/cpu_probe.py. Require actual llvmpipe renderer and successful shader compilation, draw and pixel readback. No synthetic imagery may replace game assets. Blender Cycles CPU is separate from OpenGL/Eevee; verify actual renderer. Godot Compatibility uses native context, not dummy headless rendering; verify real frame. Chromium SwiftShader remains separate. Vulkan needs Lavapipe separately. RenderDoc requires compatible native capture. Never infer phone FPS from CPU rendering.
Pipeline: actual generated ESSL -> glslang -> native CPU rendering where applicable -> WebGL Lint and Spector in separate contexts -> uninstrumented Playwright and device measurements. Preserve source art, geometry, animation, alpha, camera and physics. Route issues to Forge, Blender, Sprite Stacking/GIMP or Godot. No changes to protected meta6; no claimed visual improvement without actual game output. No debug code in releases.
