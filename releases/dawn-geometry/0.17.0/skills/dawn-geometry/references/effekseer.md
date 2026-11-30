# Effekseer — Dawn Geometry v0.7
Use the official MIT EffekseerForWebGL runtime, reference distribution 1.80.3: https://github.com/effekseer/Effekseer/releases/download/1803/EffekseerForWebGL1.80.3.zip . Official integration API: https://github.com/effekseer/EffekseerForWebGL . Pin verified checksum and retain license, authored .efkefc, textures and dependencies; no CDN or fake engine. The native runtime is external, not installed by this adapter. In offline HTML bundle WASM and all assets locally. No native claim without observed initialization and rendering.

Author restrained gold/amber/rose/violet bursts in the actual Effekseer editor: `light_slash`, `heavy_slash`, `air_slash`, `jump_burst`, `landing_dust`, `hit_sparks`, `dissolve`, `transform`. Only create requested applicable effects; no unnecessary dust/noise or white-screen flash. Use same approved effect for native and fallback. For default Three.js/Bloom path export numbered transparent PNG frames from the editor, run the existing `blender-model-animation-enhancer/effekseer-combat/scripts/pack_effect.py INPUT NEW_OUTPUT --fps 30`; preserve .efkefc and metadata, ensure frame tile <=512px and duration <=8 s. No generated substitute labeled Effekseer. This is VFX, not a replacement for real body pose stacks. The byte hash checks identity, not proof of artistic origin or quality.

`runtime/dawn-effekseer.mjs`: `loadDawnEffectAtlas` validates PNG SHA256 and dimensions before creating texture. `createDawnEffekseer` defaults to baked frames within the existing Three scene, depthTest and selective Bloom. Native context only if genuine initialized context and an actually verified pass draws against correct depth before bloom; caller owns initialization, loading, renderer/composer pass and context release. No unverified direct-to-screen draw; renderer.resetState after native draw. At context loss switch to verified atlas if available; otherwise drop effect only. Do not claim native rendering or fallback if no assets. Release atlas textures after bridge dispose; context/asset ownership stays with host.

Quarks owns continuous trails/ambient sparks only; Effekseer owns discrete combat/transform bursts. Author distinct effects, never emit both for the same cue. Both consume the same master pose and one host tick. FreeMoCap/Rigify/NLA/OpenSubdiv provide evaluated frames and authored events; physics/game controller authorizes real occurrence. For exact hit location prefer authoritative world position; `resolveDawnCue` uses semantic edge anchor at the exact sampled marker pose, not a later render pose. For delayed events retain actual world position from occurrence or omit visual event rather than inventing it. No second physics, no damage from VFX. IDs unique per occurrence including actor/action instance/marker, no replay after seek. Burst budget default 8 max16; use 4 on mobile. Cap flash response and preserve black background. Do not increase emission of Quarks when an Effekseer burst fails.

```js
import {createDawnEffekseer,loadDawnEffectAtlas,resolveDawnCue} from './runtime/dawn-effekseer.mjs';
const atlas=await loadDawnEffectAtlas(THREE,approvedPngBytes,approvedMeta);
const effects=createDawnEffekseer(THREE,scene,{bloom:fx.bloom,maxActive:4,assets:{light_slash:{atlas,duration:approvedMeta.duration,scale:.6}}});
// Existing scene tick, before sampling all actors; dt and frameTick shared with Quarks.
effects.step(dt,frameTick,{reset:didSeekOrResume});
const pose=binding.sample(elapsed,{reveal,impact:actorImpact,lod});
accents.sample(pose,{reveal,quality,reset:didSeekOrResume});
// Only on actual authorized hit event, whose world position was captured at occurrence:
if(!didSeekOrResume && actualHit) effects.emit({id:actualHit.uniqueId,cue:'light_hit',authorized:true,position:actualHit.worldPosition});
// For same-frame anchored nonphysical cue: resolveDawnCue(THREE,actor,manifest,pose,authoredAnchor).
// Use effects.impact() ONLY for its affected actor (or scene-level single actor demo).
// On multi-actor scenes keep actor impact in existing controller, never flash all actors.
particles.step(dt,frameTick);fx.render(dt);frameTick++;
// Teardown: effects.dispose(); atlas.texture.dispose();
```

Visual verification: cue matches actual contact within one rendered frame, depth occludes hidden effects, no duplicate native/baked burst, no incorrect trail after discontinuity, same original model and complete movement. Mobile portrait/landscape and WebGL unavailable path follow existing Animated World/Black Screen Guard. Syntax/host simulations are not a native or visual pass. No reports unless requested.
