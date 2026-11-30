# OpenColorIO — Dawn palette v0.8

Use genuine external OpenColorIO 2.4.2 (BSD-3-Clause), https://github.com/AcademySoftwareFoundation/OpenColorIO/tree/6918fad3f5d22ac3ef2397c754bf4268c2b58dd0 . Pin the reviewed distribution/hash on a compatible CPU worker. The fixed built-in config is `cg-config-v2.2.0_aces-v1.3_ocio-v2.4`. No claims of installation or rendering without execution. No OCIO dependency in the game browser.

`scripts/dawn_color.py` uses the actual OCIO CPU processor to convert the approved sRGB color constants into scene-linear Rec.709/sRGB. It checks the expected transfer function and black point and exports a single palette with config/cache ID. This is palette conversion, NOT an ACES display grade. Do not grade approved artwork, raw volume slices, PBR maps or alpha. For new final offline linear render candidates only, the existing Blender Model Animation Enhancer `ocio-cpu` skill may apply a separately reviewed display transform; do not use those graded images as scene-linear textures or apply it twice.

```sh
python scripts/dawn_color.py /new/dawn-palette.json
```
Use the returned actual SHA256 in the `dawn_blender.py` config: `"color_profile":{"file":"/new/dawn-palette.json","sha256":"<actual hash>"}`. For new authorized source geometry, generate a new asset pack. The RGB of the newly baked emissive tubes uses the same smoothstep arc gradient as the GLSL shader, encoded in sRGB once. Alpha, geometry, poses, OpenSubdiv, NLA, FreeMoCap and physics remain unchanged. Manifest binds `colorProfileSha256` and `atlasColorSpace:srgb`. Do not relabel old atlases. Legacy assets continue without a palette.

Use actual local profile bytes (embed in offline HTML), and the existing adapters:
```js
import {loadDawnColor} from './runtime/dawn-color.mjs';
const palette=await loadDawnColor(paletteBytes,manifest.colorProfileSha256);
const edges=createDawnEdges(THREE,capacity,{palette});
const stack=createDawnStack(THREE,atlasTextures,maxSlices,{palette});
const binding=bindBlenderDawn(THREE,gltf,manifest,{edges,stack,depth,palette});
const particles=createDawnQuarks(THREE,Q,scene,{texture:particleTexture,bloom:fx.bloom,palette});
const bursts=createDawnEffekseer(THREE,scene,{assets:authoredEffects,bloom:fx.bloom,palette});
```
Atlas textures use sRGB, flipY=false. All active hybrid actors in a single color-managed scene should use the same palette. Quarks uses matching linear arc interpolation. Author new Effekseer assets with these colors, verify the actual exported frames, and record `asset.colorProfileSha256` only after confirming the match. Native Effekseer is allowed only with a verified shared color/depth/composer pass; otherwise use genuine approved sRGB exports. The SHA binds the recipe, not visual approval or runtime provenance. No automatic recoloring of existing effects.

For a standalone Dawn scene, use scene-linear sRGB and a single final sRGB output (`renderer.outputColorSpace=THREE.SRGBColorSpace`, `renderer.toneMapping=THREE.NoToneMapping` for the intended no-tone-map aesthetic); verify actual EffectComposer output and avoid double gamma. Do not globally change an existing game's renderer settings. Bloom operates on the emissive layers, before the final display conversion. Review intensity and clipping, actual line visibility, black background, temporal stability, alpha and halos. A filmic ACES preview is a different artistic candidate, not guaranteed identical to Three.js. If real OCIO unavailable, retain legacy mode, don't generate a fake profile or claim native integration passed. No added animation clocks, no gameplay changes, no separate reports.
