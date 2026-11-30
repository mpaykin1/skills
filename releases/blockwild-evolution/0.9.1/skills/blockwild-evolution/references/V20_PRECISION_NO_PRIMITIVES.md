# BLOCKWILD PRECISION — v0.9 universal release contract

## 0. Mandatory artwork source fidelity
- No primitive procedural replacement for characters, architecture, vehicles, creatures, furniture or environment props. This means no detached spheres/cylinders/box mannequin silhouettes or copy-pasted cube sculptures as final art. Only approved real source-model volumes / genuine transparent RGBA horizontal Sprite Stacking slices. Keep original character proportions, stable identity, 8 view angles and all available full-body action poses. No single PNG extrusion masquerading as 3D. Every source-bound sprite keeps its pivot, scale, alpha, and original SHA256. Original voxel blocks of the original terrain may remain original game data; flat walkable stone and water are physical planes, not fake 3D props.
- Existing hybrid engine GPU/WebGL2 slices remain primary when verified; preserve the identical source sprites in a separate Canvas fallback if unavailable. Never claim shader/PBR parity unless browser GPU actually rendered correctly in landscape, portrait, and multiple yaw angles.
- Consult `sprite-stacking-primary`, `blender-model-animation-enhancer`, `hero-animator`, `voxel-game-creator`, `meta-game-fusion`. Route new original 3D geometry through author-approved GLB/VOX -> volume occupancy -> aligned RGBA+normal slice arrays -> mobile-compatible atlas; never generate a cheap substitute.

## 1. Size hard ceiling, preserve all gameplay data
- The original standalone HTML size in **bytes** is an absolute upper bound for the next release unless the owner expressly relaxes it. If candidate is larger, reject/recompress without losing any original content. Preserve verbatim all original source archive bytes, original audio, NPC identities and all existing input/event logic.
- Compare SHA256 of embedded source-world blobs, music and pre-existing image RGBA (for lossless images); compare byte-identical large base64 strings before/after where images were not changed. Lossy texture candidates require matched screenshots and explicit tolerance approved by owner; never silently use quality-loss codecs for player art. Avoid duplicating atlases, installing 2nd renderer/physics/RAF or downloading assets into offline HTML.
- Keep the original reference visual and native archive out of the public skill repo.

## 2. Before/after runtime and pixel guard
- Read exact `META GAME REPAIR` Anti-Freeze Guard and Solid Motion Guard skills and the `META GAME FUSION` Animated World Guard. A plugin named `META Game Precision Guard` must be discovered by exact ID or explicitly reported missing; never assume it ran.
- Use a fixed viewport (390x844 and 844x390), world seed, camera, actions, simulation time and input for the browser comparisons. Record actual rendered-frame p50/p95 durations as well as frame cadence, separate from rAF callbacks. Inspect actual image pixels; high image similarity is NOT proof of unchanged gameplay or visual improvement.
- Confirm initialization, 193/193 original sprite names (v19 baseline), independent NPC animations, player controls, scene switch, and native seven-region world when browser hardware permits. Validate source consistency, JS parse, no errors/unhandled rejections. Mark untouched native WebGL2 GPU behavior, unavailable external browser or missing animation paths UNVERIFIED. Never claim 100% game-logic preservation from a limited replay.
- One RAF owns all animations; no `setInterval` or scene update introduced for optimization, only existing world simulation. Texture and GPU objects are disposed on true ownership loss, not while shared.

## 3. Allowed optimizations in descending risk order
1. Cache invariant geometry (stone speck world positions, leaves/caustic seed constants) and CanvasGradient objects for unchanged viewport. Keep mathematically equivalent moving phase and light intensity; NEVER freeze natural animation to increase FPS.
2. Conservative screen culling: skip only fully invisible tree sprites, source-volume slices, reflection ripples and pool caustics with ample margin. Never skip whole NPCs, drop action events or remove colliders because offscreen; their simulation continues.
3. Cache WebGL2 uniform locations after successful shader link; avoid per-draw shader compilation, duplicate texture uploads, per-frame new matrices and CPU->GPU copies if alternatives retain identical visuals. Treat 2.5D fallback and GPU renderer as separate unverified timing domains.
4. Lossless WebP/Oxipng on image assets only with exact decoded RGBA parity, preserving alphas and approved atlases. Optional KTX2/glTF-Transform/meshoptimizer only when author-approved source and compatible verified decoder are available; keep lossless fallback.
5. Adaptive render resolution may change internal DPR only when actual rolling rendered frame time shows need; no hard disable of AI, jumping, physics, NPC animation, collision or combat events.

## 4. Deterministic tool
- `scripts/precision_optimize_v20.py --source FILE_v19.html --out FILE_v20.html` runs exact source-anchored replacements and refuses mismatches or a size increase. Original is read-only. Reproduce the same bytes and structural hashes. This is a bounded adapter for v19; do not apply to unrelated games unless their source anchors match.
- No fabricated FPS boost: if a clean A/B run shows p95 or input regression, roll back only the offending optimization, then rerun. If real GPU is not available, report FPS as unverified GPU rather than promoting a provisional build to PASS.
