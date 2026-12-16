# GIANT MIST — reusable original 3D scene preset v2.7

Open index.html directly (all engine/model bytes embedded; no network). Desktop: WASD or arrows move monk, drag rotates/pans view. This is an interactive atmospheric prototype, not a complete game with goals/combat. The original version is preserved. 

Source: scene_v27.js, giant_hand_v2.glb and giant_hand_v2.blend (original 17-bone hand with animation), monk_mesh_v27.json and monk_v27.blend (continuous robe, 2752 vertices). Build hand script and earlier monk construction/fitting scripts preserve authoring provenance; fit_monk_v27.py is historical and requires local reference descriptors and rendered captures, not bundled. The supplied final Blender source already incorporates its correction. export_monk.py exports editable geometry to a separate JSON without overwriting the reference.

Copy the finished scene: python build.py --out PATH.html
Rebuild from source: python build.py --out NEW.html --rebuild (Node/npm, network for pinned dependencies; Python 3). Uses the canonical package runtime, no duplicate fog implementation. No copyrighted reference frames or user screenshots are distributed.

Art direction and reusable controls: see the parent SKILL.md Giant Mist preset section. Do not change accepted assets during a local correction. The reported 97.35% is the prior normalized monk mask IoU at one fixed threshold, not the whole scene or all viewpoints; threshold sensitivity and exact cloth motion remain unresolved. Mobile touch movement and full game mechanics are not implemented in this prototype.
