---
name: meta-character-forge
description: Generate original rigged 3D character families from a CC0 human anatomical basis, with structural wardrobe, equipment, seeded proportions, procedural animation and offline Atlas Lithium optimization. Use for new humanoid characters and independent original designs, never for reproducing specific game characters.
---

# META Character Forge v0.1

## Execution
Requires local Blender 4.3+, Python 3 and Node.js. No Kaggle, network or paid APIs after installation.
Run from this skill directory:
```sh
blender -b -t 2 --python-exit-code 1 --python generate.py -- --family all --seed 17 --out output
mkdir -p compact mobile
for f in output/*.glb; do
  b=$(basename "$f" .glb)
  python atlas-lithium/compact_animation.py "$f" "compact/$b.glb"
  node atlas-lithium/meshopt_lossless.cjs "compact/$b.glb" "mobile/$b"
done
python viewer/build_viewer.py mobile META-Character-Forge.html
```
For a new family choose a profile `surveyor`, `courier`, `mechanic` and seed or add an independently designed profile. Base body topology and 53-bone rig are generic CC0 from MakeHuman MPFB2. Do not copy identifiable game assets, silhouettes, clothing, names, textures or animation sequences. Study only general techniques of construction, bone hierarchy, deformation, retargeting, material slots and LOD; never import unlicensed geometry or train on it. Source: https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc ; exact asset license in data/MPFB-LICENSE.md. No MPFB application code is included.

## Family contract
1. Independently specify anatomy, silhouette, costume layer construction, functional equipment and motion profile. Make changes structural; changing colors or scale is not sufficient.
2. Generate seeded proportions, conform on the anatomical surface, independently build garment shells and gear, transfer normalized skin weights; use META Organic Irregularity for controlled seam and garment deviations, not joint corruption.
3. Preserve anatomical joint placement and actual weights. Author distinct clips; v0.1 exports Idle, Walk, Run, Wave as real skeletal animation. These are FK prototypes, not contact-correct production clips.
4. Apply Atlas Lithium: remove rest-equivalent animation tracks within 1e-6, deduplicate accessors, then losslessly compress bufferViews using Meshopt with decoded byte verification. Retain raw source GLB. Never claim lossless end-to-end when an epsilon stage is used. The target is <500 KB per animated GLB; current candidates are above that budget. No quality percentage without measurement.
5. Inspect normal/tangent, silhouettes at multiple angles, skin deformation and collisions, foot contacts, texture/material detail. If failures remain, mark candidate only. Add physical collision proxy, IK/foot locking, wardrobe clipping checks, procedural PBR detail, retargeting and LOD before claiming production readiness.
6. Publish original candidate models and reusable generator to META Assets in the existing work branch. No edits to meta6/main.

## Current scope
Three original wardrobe archetypes, one generic humanoid topology, 53 bones, 4 FK clips each, seeded anatomy and garment variation. Not a trained neural network; this is an executable procedural skill. High-fidelity fabric textures, diverse hair/face topology, accessories with animated physical joints, full animation retarget and phone FPS validation remain future work.
