---
name: meta-sdf-csg
description: Procedural SDF modeling companion for HYBRID and REAL ASCII; use when adding organic shapes, carved architecture, topology changes or parametric sculpture. Candidate v0.1.0.
---
# META SDF / CSG v0.1.0
Preserve existing approved geometry and animation. This is a companion, not a replacement renderer.
- `../../sdf-operations.glsl`: original Shader Park MIT operators, upstream blob 51d175351c53def2168505cdad2ce6285b5b79be. `subtract(cutter, solid)`, not the reversed order; `smoothAdd(a,b,k)` requires positive k. Use GLSL highp and a shared clock.
- `../../demo.html`: standalone WebGL2 candidate, three shape grammars (vaulted sanctuary, branching organism, rotating astrolabe), dynamic cutting, triplanar surface glyph atlas and adaptive framebuffer. No network dependencies. No gameplay or collider claims.
- Before integrating a game: route semantic materials and animated shapes through existing HYBRID Living Motion/Surfaces; retain original meshes. Bound SDF evaluation to local volumes, use conservative step, verify depth composition and normal consistency. Bake static volumes to indexed mesh and maintain collision parity before gameplay use. Never let the visual cutter silently bypass physics. Do not describe implicit rendering as polygonal export.
- Next: JSDF real library adapter and meshing, Three BVH CSG 0.0.18 mesh adapter (with compatible Three/BVH dependencies), ProcSDF graph import after format review; integrate with current Atlas renderer and verify actual iPhone WebGL2 performance. No dependency counted before runtime execution.
- Current verification: exact GLSL compiled/linked in Mesa EGL; six nonempty changing 128x128 software-rendered frames, GL error 0. JS parses. Browser WebGL2 unavailable in current environment; mobile/Atlas integration unverified.
