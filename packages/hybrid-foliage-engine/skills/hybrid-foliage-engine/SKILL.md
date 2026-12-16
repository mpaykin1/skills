---
name: hybrid-foliage-engine
description: Generate animated procedural foliage and forests using the approved autonomous WebGL2 GLSL reference, GPU instancing, spatial LOD, wind and optional geometry-bound ASCII. Use for trees, grass and foliage in META games.
---
# HYBRID FOLIAGE ENGINE
Use references/approved-v08.html as immutable executable baseline. Owner confirmed it opens on iPhone. Copy before modifying; do not replace approved visuals or rewrite the renderer unnecessarily.

## Implementation contract
- Preserve seeded crown sampling: ellipsoid surface with radial jitter; birch elongated crowns, oak clustered crowns, spruce tiered crowns. Preserve bark and leaf palette, ground, grass and path. Arbitrary mesh surface sampling is a future extension, not implemented by the baseline.
- Preserve 11-float instance layout (position, scale, color, angle, kind), VAOs, divisors and drawArraysInstanced. Generate once; partition into 16-unit cells, use reduced density beyond 35 units, retain full trunks, conservative view/distance culling.
- Preserve GPU leaf and grass deformation and shared spatial wind phase. Host adapter calls window.HybridFoliage.setWind([x,z],strength) and getWind(); direction normalized, strength clamped 0–3. This is an adapter contract, not proof of integration into the external HYBRID runtime.
- Preserve procedural light, depth fog and projected moving shadows; these are not shadow maps or mutual leaf shading.
- Preserve geometry/world-coordinate ASCII toggle; this is local glyph styling, not the external Real ASCII renderer.
- Preserve touch joystick, drag camera, keyboard movement, adaptive resolution and offline operation.

## Mandatory compatibility gate
- Match highp float and int in both GLSL stages; never use reserved GLSL identifiers such as patch. Compile and link actual shaders and show stage-specific logs directly. Preserve approved v08 bytes.
- Verify two nonempty rendered frames, motion, controls, portrait and landscape, context loss and recovery. Do not mark release verified from syntax alone. If no compatible renderer exists, report failure explicitly; do not silently substitute simplified artwork.
- Integrate into host HYBRID and Real ASCII only through explicit adapters with actual rendered verification; keep standalone baseline intact. Do not claim mobile FPS or publication without evidence.

## Canonical integration routes
- HYBRID ATLAS LITHIUM: read [meta-hybrid-atlas-lithium](../../../meta-hybrid-atlas-lithium/skills/meta-hybrid-atlas-lithium/SKILL.md). Reuse the host WebGL context, clock and camera; transfer the seeded instance generation, per-kind wind deformation and chunk selection into the host render pass. Do not start a second standalone renderer inside the host. Bind host wind direction and strength through the approved baseline API or an equivalent explicit uniform adapter. Preserve the rest-space positions, bounds, culling and original art. The baseline has two density levels, not six-level native Lithium.
- Real ASCII: read [real-ascii-converter](../../../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/SKILL.md). Tag foliage, bark and terrain by semantics. Keep per-leaf local coordinates before wind deformation; preserve per-instance IDs, glyph phase, silhouette, depth and lighting. Use the host material adapter for native GLSL or the converter for Three.js with reviewed custom shader anchors; do not substitute an overlay or claim the baseline ASCII toggle is the external converter. No second renderer or duplicated simulation loop.
- Run the applicable animated-world, art-direction and mobile guards. The baseline HTML is owner-confirmed for launch on iPhone; external integrations and measured FPS remain unverified. Keep the baseline immutable (Git blob 51d738ec73677b4ef9122d5713fabe8426268ac7).

## Executable host adapter — candidate
Use [runtime/foliage-host.mjs](runtime/foliage-host.mjs), extracted from approved v0.8, rather than copying the standalone page into an existing game. [references/host-integration.html](references/host-integration.html) is the standalone candidate using the same module in its existing frame loop.

```js
import { createFoliageHost } from './runtime/foliage-host.mjs';
const foliage = createFoliageHost(gl, {seed:82});
// Inside the host's opaque frame pass, with depth testing and depth writes enabled:
const stats = foliage.draw({
  eye: cameraPosition, viewProjection: cameraViewProjection, forward: cameraForward,
  aspect: viewportWidth / viewportHeight, time: simulationTimeSeconds,
  windDirection: [windX, windZ], windStrength: windAmplitude,
  ground: false, shadows: false, ascii: false
});
// On world unload: foliage.dispose(); recreate on context restore.
```

- Camera matrix is column-major WebGL view-projection; forward is a normalized world-space camera direction. Without matrix use baseline yaw/pitch/aspect convention. Module never creates a context, clears a framebuffer or starts its own frame loop; restores the host program and VAO after drawing. Caller owns framebuffer, depth, blending, culling, viewport and context-loss lifecycle. Disable planar shadows on nonflat host terrain until integrated with its real ground/shadow pass. Seed generation uses the approved forest footprint and flat terrain; adapting to arbitrary host terrain remains separate work.
- Native material ASCII path uses local leaf/grass and bark coordinates and stable rest-space ground coordinates, with the approved glyph palette. It is not proof of integration with the external Real ASCII converter. The host sample can toggle original and ASCII without restarting geometry or simulation.
- Status: module and sample created, JavaScript syntax checked; Chromium in the available environment could not create WebGL2, so actual render, animation, mobile FPS, matrix camera path and full external converter acceptance are still pending. The approved v0.8 HTML remains unchanged.
