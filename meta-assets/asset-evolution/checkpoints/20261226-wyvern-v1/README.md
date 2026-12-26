# META Asset Evolution — Wyvern family (candidate)

Two generated rigged creatures, Ironback and Needlewing, from MIT-licensed Tailfin [procedural source](https://github.com/felixpy/tailfin/tree/905a6323d50ffa571c5c6c0ee0d68885c08521a6/studio/wyvern). Each 284,810 vertices, 78 bones. The generated geometry and rig preserve original source topology and skin weights; profile transforms change span, torso, neck and tail. Original tack and AO bake are omitted for unsaddled creatures. No gait/flight animation yet.

## Get both models
Run `python restore_models.py` in this directory after checkout. It joins the actual packed Ironback model and reconstructs Needlewing from a deduplicated delta using SHA-256 validation. Output is in restored/. GLBs require EXT_meshopt_compression and EXT_texture_webp; the included Meshopt decoder may be connected to Three.js GLTFLoader. Lossless describes the encoded generated geometry and decoded texture pixels, not exact source-game appearance.

## Recreate variants
`blender -b --factory-startup -t 4 --python-exit-code 1 --python studio/wyvern/evolve_monster.py -- ironback /absolute/result.glb`

`python extract_webp.py result.glb webp`

`node meshopt_lossless.cjs result.glb packed webp`

MIT notices included. The project remains a reusable candidate pending locomotion and game integration. No external music included.
