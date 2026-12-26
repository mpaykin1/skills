---
name: nexus-bridge-yoru
description: Route Yoru static GLB optimization candidates to Atlas Lithium and META FINISH.
---
Use optimize.py SOURCE.glb CANDIDATE.glb with MESH_PREP_NODE_DEPS pointing to installed upstream Node dependencies. Default ratio .8, max deviation .25 percent of bounding diagonal. Never overwrite original. Reject animated assets until Hero Animator parity is implemented. Candidate requires independent visual comparison, Atlas Lithium and META FINISH approval before sandbox integration. No automatic production publishing. Dependencies and execution not yet verified.
## Hero Animator motion route
Run `blender -b SOURCE.blend --python-exit-code 1 --python audit_motion.py -- --armature NAME --feet FOOT1 FOOT2 --loop yes --motion root` with actual bone names and motion type. Repeat per approved active action. Findings are diagnostic only, never automatic approval. Preserve original animation; apply solid-motion-guard and independent parity before delivery. No source save. Animated mesh simplification remains blocked until parity adapter is implemented.

## Atlas Lithium animated candidate pipeline
Run `python pipeline.py SOURCE.glb CANDIDATE.glb --contacts contacts.json` with explicit JSON array of contact bone names, Blender, Node and MESH_PREP_NODE_DEPS. Runs Meshopt, exact skeletal input comparison and independent Blender sampled pose comparison; stops on any failure. Candidate only; no automatic publication. Solid-motion-guard, visual parity, runtime decoder and META FINISH approval remain mandatory. Execution and compressed GLB importer compatibility are unverified.
