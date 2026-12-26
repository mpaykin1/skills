# Wyvern contact gait v3
Four rigged profiles now have Walk_InPlace and Walk_RootMotion, 97 keyframes per 1.6 s cycle at 2.5 m travel. 193 interpolated pose samples per model, actual skinned contact vertex checks. Hind-foot contact only; wings remain spread, not a fully validated quadrupedal gait. Dynamic balance, flight, full collision and runtime acceptance pending.

Generate: `python gait.py OPTIMIZED.glb RAW.glb OUTPUT.glb` (NumPy/SciPy).
Restore exact animated optimized GLB: `python animation_delta.py restore BASE_OPTIMIZED.glb MODEL-animation.delta.b64 MODEL-Walk.glb`. Patch is checked against base and output SHA-256. Base Ironback/Needlewing are in earlier checkpoint; Crownback/Reedclaw base binaries remain in asset library, not yet mirrored. Full animated optimized binaries are in the autonomous atlas stored in the asset library. No geometry bytes modified.
