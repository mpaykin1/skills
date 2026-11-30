# Dawn Renderer 0.2 — Three.js + GLSL + pmndrs/postprocessing
Use real installed `three` and `postprocessing` from the host project; never install latest blindly. Resolve compatible peerDependency ranges from package manifests; preserve the host lockfile and bundle locally for offline HTML. Upstreams: https://github.com/mrdoob/three.js and https://github.com/pmndrs/postprocessing (MIT). Documentation: https://threejs.org/docs/pages/ShaderMaterial.html and https://pmndrs.github.io/postprocessing/public/docs/.

## Integration
`runtime/dawn-renderer.mjs` implements semantic edge ribbons with pixel-width GLSL, continuous emissive arc gradients, near-plane clipping, a synchronized baked-frame sampler, genuine RGBA atlas planes, and selective bloom. It accepts real modules rather than importing unverified versions. It does not generate a mesh or sprite atlas from text. `applyRig(t,clip)` must seek the real mixer/action and update matrices; `edgesAt(t,clip)` must extract animated positions from that same evaluated rig in actor local coordinates. For source-authored edges calculate strength continuously in [0,1] from semantic rank and view direction; no triangle wireframe. Keep distant visible edges 0.02–0.12. No automatic hidden edge reveal. Arc values are continuous distances along the authored paths normalized to [0,1]. Choose consistent endpoint ordering.

```js
import * as THREE from 'three';
import * as PP from 'postprocessing';
import {createDawnEdges,createDawnStack,sampleDawnPose,createDawnComposer} from './runtime/dawn-renderer.mjs';
// Existing actor, scene, camera, renderer, loaded atlasTextures, manifest, clip, rig and authored edgesAt are supplied by the actual asset pipeline.
const edges=createDawnEdges(THREE,edgeCapacity);
const stack=createDawnStack(THREE,atlasTextures,maxSlices);
actor.add(edges.mesh,stack.group);
const fx=createDawnComposer(THREE,PP,renderer,scene,camera,[edges.mesh,...stack.group.children]);
function resize(w,h,dpr){renderer.setPixelRatio(dpr);renderer.setSize(w,h);edges.resize(w,h,dpr);fx.resize(w,h);}
function render(elapsed,dt){sampleDawnPose(clip,elapsed,{applyRig,edgesAt,edges,stack,pages:manifest.atlasPages});fx.render(dt);}
```
Set camera aspect/projection during resize; scene background black for studio. `elapsed` is local clip time, not frame count; seek or transition using the host gameplay controller. The actual evaluated frame is shared by geometry and stack; light wave remains smooth between frames. Root motion is applied once at actor root. For edge-on stack views use the same source-volume 3D details or raymarch viewer from Living Image Animator rather than claiming flat planes alone are adequate. Only add depth proxies when opaque geometry must occlude the emission; depth proxy material is available, but not assigned indiscriminately. Transparent internal emissive volumes require a distinct depth strategy. No duplicate full silhouettes or additive haze. Use linear RGB/sRGB-aware atlas loading (`flipY=false`, `SRGBColorSpace` for color data; masks remain linear); tune HDR, output transform, and alpha on actual browser output. Dispose only resources owned by each adapter, not shared texture assets. For GPU limitation use compatible direct renderer and real approved pose fallback; do not hide black screens. Source syntax was checked; browser execution requires installed upstream libraries and an actual asset.

## Next integrations, ranked
1. Blender CLI + Rigify + NLA: master rig, semantic edge groups, bake exactly the same evaluated pose to GLB and RGBA volume; reuse Asset Forge and Meta Game Fusion contracts.
2. danielwh2/sprite-stacking (four-view props) + trimesh/NumPy/Pillow for real mesh slices; never infer full actor poses from one view. Reuse official SHA-pinned integration from Living Image Animator.
3. Quarks + Effekseer: clip event-driven glowing particles/trails; use the same local clip clock; no particle storm.
4. OpenSubdiv + FreeMoCap: refine source geometry before rig/pose bake; retarget natural motion with the existing Blender skills.
5. OpenColorIO: stable reference palette; glTF Transform + meshoptimizer: preserve rig, lines, and texture alpha; never optimize away semantic edge groups.
6. glslang + WebGL Lint + Spector.js + Mesa llvmpipe: validate real shaders and actual frames; do not claim success without execution.
7. OpenVDB/NanoVDB/Mantaflow only for justified animated light volumes, not default haze; Rapier for actual collisions when a game needs them.
