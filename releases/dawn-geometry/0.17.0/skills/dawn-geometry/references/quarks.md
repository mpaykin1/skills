# Three.js Quarks — light motion integration v0.6
Official MIT upstream https://github.com/Alchemist0823/three.quarks and https://docs.quarks.art/docs/core-components/particle-system ; rendering https://docs.quarks.art/docs/core-components/renderers . Candidate version three.quarks 0.17.1; verify actual package peer dependencies against host three/postprocessing, pin lockfile and include license. Do not claim installed if registry unavailable. Use the genuine library in an existing host project; offline HTML bundles it locally. This adapter contains no copied third-party engine. No CDN or fallback fake Quarks.

`runtime/dawn-quarks.mjs` consumes the existing pose frame (semantic edge index and fraction), not a new rig or a separately animated object. For each emitter author `{edge: integer, u: 0..1, kind:'spark'|'trail', rate:6}` against a stable semantic edge ordering throughout the clip. On refined OpenSubdiv curves choose a stable segment; the edge list must keep stable identity across all poses. Use only significant accents, no particle cloud; dark rear lines stay faint. Use the same color palette as GLSL; supply a small approved soft alpha sprite texture shared across emitters. Emissive particles use depthTest, not depthWrite; add actual rendered batch meshes to existing SelectiveBloomEffect. World-space particles leave motion traces rather than attaching old particles to the moving body. Emitters are in actor local space just like edges/slices; source root transform occurs exactly once. Rate scales with reveal, semantic brightness and quality. Short lifetimes and capped emitter/rate budgets bound overdraw. One batched renderer per scene, one monotonic host render tick; no independent RAF, physics or timeline. Restart on discontinuity, explicit seeks, actor teleport and clip wrap to avoid false streaks. For long suspension resume with reset, do not replay missed emission. Authored game impact cues should drive a separate bounded effect later via Effekseer, not gameplay damage from Quarks.

```js
import * as THREE from 'three';
import * as Q from 'three.quarks';
import {createDawnQuarks} from './runtime/dawn-quarks.mjs';
// actor contains the GLB, depth proxy, edges and stack; fx is existing Dawn composer.
const particles=createDawnQuarks(THREE,Q,scene,{texture:approvedParticleTexture,bloom:fx.bloom});
const accents=particles.attach(actor,manifest,[{edge:authoredEdgeIndex,u:.75,kind:'trail',rate:8}]);
// Existing host frame, elapsed is the single actor clock:
const pose=binding.sample(elapsed,{reveal,impact,lod});
accents.sample(pose,{reveal,quality,reset:didSeekOrResume});
// After ALL actors have sampled, once per scene:
particles.step(dt,frameTick++);
fx.render(dt);
// On removal accents.dispose(); on scene disposal particles.dispose();
```

For multiple actors use same `particles` and separate attach handles. Optional effects must never remove or substitute original models, depth, sprite stacks, physics or animations. The shared pose originates from FreeMoCap/Rigify/NLA and OpenSubdiv when used; all new emitters consume that same frame. Validate actual particle fading, occlusion and selection with real browser frames; check edge-on and mobile. If effect cannot run, retain working Dawn base and explicitly mark particles unavailable. No visual PASS from syntax checks or missing dependencies.
