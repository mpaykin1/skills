---
name: hybrid-foliage-engine
description: Generate animated procedural foliage and forests using the approved autonomous WebGL2 GLSL reference, GPU instancing, spatial LOD, wind and optional geometry-bound ASCII; plus HybridSurface, which places hair, fur, feathers, glowing threads, leaves or crystals on the surface of any triangle model with the same wind. Use for trees, grass, foliage, hair, fur, plumage and surface growth in META games.
---
# HYBRID FOLIAGE ENGINE
Use references/approved-v08.html as immutable executable baseline. Owner confirmed it opens on iPhone. Copy before modifying; do not replace approved visuals or rewrite the renderer unnecessarily.

## Implementation contract
- Preserve seeded crown sampling: ellipsoid surface with radial jitter; birch elongated crowns, oak clustered crowns, spruce tiered crowns. Preserve bark and leaf palette, ground, grass and path. The v08 baseline itself samples only ellipsoids; placement on any model is the HybridSurface extension below (separate file, baseline untouched).
- Preserve 11-float instance layout (position, scale, color, angle, kind), VAOs, divisors and drawArraysInstanced. Generate once; partition into 16-unit cells, use reduced density beyond 35 units, retain full trunks, conservative view/distance culling.
- Preserve GPU leaf and grass deformation and shared spatial wind phase. Host adapter calls window.HybridFoliage.setWind([x,z],strength) and getWind(); direction normalized, strength clamped 0–3. This is an adapter contract, not proof of integration into the external HYBRID runtime.
- Preserve procedural light, depth fog and projected moving shadows; these are not shadow maps or mutual leaf shading.
- Preserve geometry/world-coordinate ASCII toggle; this is local glyph styling, not the external Real ASCII renderer.
- Preserve touch joystick, drag camera, keyboard movement, adaptive resolution and offline operation.

## Mandatory compatibility gate
- Match highp float and int in both GLSL stages; never use reserved GLSL identifiers such as patch. Compile and link actual shaders and show stage-specific logs directly. Preserve approved v08 bytes.
- Verify two nonempty rendered frames, motion, controls, portrait and landscape, context loss and recovery. Do not mark release verified from syntax alone. If no compatible renderer exists, report failure explicitly; do not silently substitute simplified artwork.
- Integrate into host HYBRID and Real ASCII only through explicit adapters with actual rendered verification; keep standalone baseline intact. Do not claim mobile FPS or publication without evidence.

## HybridSurface: placement on ANY model (extension)
Files: references/surface-strands.js (window.HybridSurface, about 6 KB, own IIFE scope) and demo/index.html (4 scenes: figure with flowing hair, beast with fur, crow with feathers, tree with white glowing threads; icon switcher, gust button, shared wind). Verified in headless Chromium (SwiftShader): shaders compile, 0 errors, nonempty moving frames in portrait and landscape, context loss and recovery. Not yet checked on a real iPhone.

### 1. Model format and sampling
- Model = flat triangle soup: P (9 floats per triangle), N (vertex normals), B (bone index per vertex; 20+ means emissive, bone = B-20).
- sampleSurface(model, count, seed, weight?) picks triangles by area (CDF + binary search), point by barycentric with r1=sqrt(rand), normal interpolated. Seeded, same result every run. weight(x,y,z,nx,ny,nz,bone) returns 0..1 to mask zones (0 = nothing grows there: eyes, beak, face).
- pack(samples, seed, fn) builds the SAME 11-float layout as v08 plus a bind stream Bd = vec4(normal.xyz, bone) at attribute location 5. fn(p,n,bone,rand) returns {w,l,d,c:[r,g,b],a,k, n?, b?}: w width, l length, d droop/lift, a angle or phase, k kind, optional combed normal n and bone b.
- explicit([[pos,normal,bone], ...]) gives hand-placed instances (wing primaries, tail fan).
- Backward compatible: with no bind stream the normal is zero, the shader uses "up" and bone 0, so v08 data still works.

```js
const S=HybridSurface.sampleSurface(model,3000,7,(x,y,z,nx,ny,nz,b)=>b===1&&y>1.5?1:0);   // only the head bone
const hair=HybridSurface.pack(S,8,(p,n,b,r)=>({w:.006,l:.6+r()*.5,d:1.2,c:[.1,.09,.1],k:5,a:p[0]*9+p[2]*5,
  n:norm(add(scale(n,.45),[0,-.15,-.55]))}));                                   // comb back and down
const B=HybridSurface.createBatcher(gl), hairBatch=B.batch(hair,14);           // 14 segments -> strand strip
```

### 2. Kinds
5 hair, 6 fur, 7 glowing thread (draw additive, no depth write), 8 feather, 9 leaf/petal/crystal card. Kinds 5-7 are strands, 8-9 are cards.

### 3. Strands (kinds 5-7)
- Base mesh is a TRIANGLE_STRIP of (side, s) pairs, s = 0 root to 1 tip; low-detail strip with half the segments when quality < 0.7.
- GPU curve without stretching: P(s) = R + normalize(n + down*droop*s + gust(R,s,phase)*s*stiff) * L*s. The root is fixed, the tip moves most.
- Wind phase travels along the strand (terms like uT*1.6 + q*.9 - s*2.6), so the wave runs from root to tip and from strand to strand in world space; neighbouring strands share phase by position, so hair moves in locks, not noise.
- Stiffness: fur .22, hair 1.0, threads .55.
- Up to 2 sphere colliders (uColl) keep hair out of the head and shoulders.
- Ribbon faces the camera. Pixel clamp: if the strand is thinner than 1 px it is widened to 1 px and its coverage goes to alpha; with MSAA use SAMPLE_ALPHA_TO_COVERAGE. This removes shimmer on thin hair.

### 4. Cards (kinds 8-9)
Oriented by the surface normal and combed along the bone's local -Z projected on the surface, so feathers lie toward the tail; angle = extra comb rotation. Small flutter along the normal from the same gust function.

### 5. Bones
Up to 12 rigid bones (uniform mat4 uB[12]). Chains get temporal offsets (tail segment i rotates by sin(t*1.7 - i*.55) on top of its parent, outer wing lags inner wing by .9 rad) so motion flows. Body mesh and its instances use the same bone index, so hair, fur and feathers stay attached while the body moves.

### 6. Rules learned in the demo
- Draw count = min(batch.count, max(64, count*density)). Never draw more instances than the buffer holds: the extra ones read garbage and show as long glowing streaks.
- Uniform bone array index must stay below its size (bone 20+ is subtracted before indexing).
- Density LOD: draw a prefix of a shuffled batch (count*(.45+.55*quality)); adaptive quality from frame time.
- Ground plane fades out with distance (no straight horizon edge).
- Air particles (ash, snow, sparks, motes) are one gl.POINTS draw using gl_VertexID hashes and the accumulated wind offset; no CPU loop per particle.

### 7. Where it fits
Hair (Living Ink woman), fur of creatures, crow plumage, white threads on a tree, moss/flowers/crystals on any building model, shard piles, grass on a graveyard that lies down from a blast (feed blast as a gust centre). Crowd on a wall can use the same sampler with card kind and a person sprite. Spider web needs a separate line generator (not done).
