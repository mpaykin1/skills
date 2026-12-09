---
name: glsl-precision-guard
description: Mandatory GLSL ES 3.00 precision and program-link guard for every Real ASCII and HYBRID creation, repair, shader, particle or postprocess change, especially iOS Safari/WebKit.
---
# GLSL PRECISION GUARD
Always apply together with hybrid-3d-ascii and all Real ASCII shaders before returning an autonomous HTML.
- Error prevented: `Precisions of uniform 'kind' differ between VERTEX and FRAGMENT shaders`. GLSL ES vertex and fragment have different implicit integer precision defaults. Every shader stage must declare `precision highp float; precision highp int;` immediately after `#version 300 es`. Shared uniforms and interstage varyings must have the same type, array length, interpolation (where applicable), and explicit precision in both stages, e.g. `uniform highp int kind;`, `flat out highp int mat;` and `flat in highp int mat;`.
- Embed the actual `shader-precision.mjs` functions into the HTML and route every shader program through `compileHybridProgram`, not merely a text checklist. For imported shaders, ensure later precision defaults or explicitly qualified interfaces do not conflict; do not blindly change intended local arithmetic precision. Keep models, materials, effects, and original animations unchanged.
- Compile AND link every pair of actual final shader sources, including particles, shadows, fog, postprocess and water. Check actual `COMPILE_STATUS`, `LINK_STATUS`, framebuffer completeness and render changing frames. Never treat JS syntax validation as a GPU link test. Before delivery, fix all errors; if GPU access is unavailable disclose the limitation and do not claim WebKit runtime verification. No report unless asked.
