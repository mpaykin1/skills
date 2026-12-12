---
name: rbdl-motion-quality
description: RBDL 3.3.1 independent native inverse-dynamics cross-check of Pinocchio and protected SciPy candidates. Fixed-base calibrated unloaded URDF; integrates OpenSim, MuJoCo, Blender and Sprite Stacking. Fail closed without actual native engines.
---
# RBDL motion quality
Read `references/integration.md` before use. Run native RBDL and Pinocchio on identical reviewed scalar-joint models, gravity and samples. Never substitute a synthetic calculation for native execution. Keep original model and motion unchanged. Reject disagreement or regression; route loaded or floating creatures to calibrated MuJoCo/OpenSim, not this limited cross-check. Preserve all existing skills and visual/identity gates.
