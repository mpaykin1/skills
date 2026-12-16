---
name: meta-neural-motion-engine
description: Generate, retarget, physically refine and play adaptive skeletal character motions using MotionBricks, Kimodo, ARDY, ProtoMotions and motion matching; use for text-to-motion, transitions, locomotion, NPCs, creatures and mobile game animation.
version: 0.1.0
---
# META NEURAL MOTION ENGINE — candidate v0.1.0

## Mandatory routing
Read META FINISH FAST, animation-quality, solid-motion-guard, cpu-execution-first, gltf-quality-gate and meta-hybrid-atlas-lithium from the canonical catalog. Apply animated-world-guard to playable scenes. Respect frame-by-frame-characters for approved 2D art: never deform or interpolate original painted cels. For skeletal characters preserve original mesh, rig, appearance and gameplay. No second physics owner; no external paid APIs. One free, locally executable producer and one consumer first; expand only after successful native execution.

## Source selection and licensing
These are source candidates, NOT installed integrations. Before use pin an exact upstream commit, read its LICENSE plus licenses of weights, data, exported motions, encoders and assets; record SHA256 of checkpoints and source data in the asset manifest. No unknown, NC, evaluation-only or territory-restricted asset in a globally distributed commercial game. Keep research outputs separate; never assume an Apache/MIT code license covers weights or motions.

| Source | Role | License gate |
|---|---|---|
| https://github.com/NVlabs/motionbricks | Modular latent motion primitives, constrained pose synthesis and in-betweening | Code Apache-2.0 subject to file exceptions; NVIDIA model terms separately; BONES evaluation samples excluded |
| https://github.com/localai-org/motion-bricks.cpp | Native GGML CPU/Vulkan inference candidate; priority for offline production | Apache-2.0 code, converted weights NVIDIA terms; verify actual supported formats/backend |
| https://github.com/nv-tlabs/kimodo | Text and spatial/keyframe constrained motion generation | Apache-2.0 code; model/encoder/data terms separately |
| https://github.com/nv-tlabs/ardy | Interactive autoregressive motion with root/pose constraints | Apache-2.0 code; checkpoint and encoder terms separately |
| https://github.com/NVlabs/ProtoMotions | Physics-based humanoid controllers, motion imitation and retargeting | Apache-2.0 code; verify simulator, data and policy assets |
| https://research.nvidia.com/labs/par/projects/maskedmimic/ | Masked motion tracking, environmental adaptation | Prefer current ProtoMotions implementation; do not duplicate |
| https://github.com/sebastianstarke/AI4Animation | Phase-aware control, human and quadruped research | Verify each project code/data license before use |
| https://github.com/facebookresearch/ai4animationpy | Python motion processing and learned control | CC BY-NC 4.0: exclude from commercial pipeline |
| https://github.com/Tencent-Hunyuan/HY-Motion-1.0 | Human text-to-motion research | Custom territory-limited terms: exclude from global shipping unless separately authorized |
| https://github.com/xbpeng/MimicKit | AMP/ASE and motion imitation controllers | Apache-2.0 code; models/data separately |
| https://github.com/nv-tlabs/ASE | Composable physical skills | Prefer maintained MimicKit/ProtoMotions route; check legacy license and assets |
| https://github.com/paulstarke/PhaseBetweener | Phase-constrained sparse keyframes | Verify code, weights and training set before use |
| https://github.com/RedOrient/Learned-Motion-Matching | Learned locomotion research | License unverified; no production use until resolved |
| https://github.com/OrpanAp/Motion-Matching-Playground | Browser matching and inertialization | Verify code license; use only authorized original animations |
| https://github.com/orangeduck/Motion-Matching | Reference conventional/learned matching | MIT code; example dataset CC BY-NC-ND 4.0 excluded |

Model license source: https://huggingface.co/nvidia/MotionBricks ; NVIDIA model weights and example motion data are distinct grants. Do not label a model open-source merely because weights are downloadable.

## Execution workflow
1. Inventory exact game rig(s), rest transforms, bone names, limb lengths, actual required actions and interaction surfaces. Preserve an immutable approved GLB and previous playable build. Classify humanoid, quadruped, flying or custom anatomy; humanoid generators are not valid for a quadruped by default.
2. Author request: action, duration, seed, trajectory in meters, start/end poses, time-indexed joint/contact constraints, terrain/obstacle dimensions and source rig. Generate offline first via MotionBricks.cpp or official Python MotionBricks/Kimodo; use ARDY only when interactive latency is necessary and measured. Fetch pinned upstream README and invoke the actual documented CLI/demo; do not invent flags or substitute a procedural imitation. For a new source, run its documented sample in its isolated environment before adapting own assets; sample results are not shippable unless licensed. Preserve actual stdout, output file and source version for internal reproducibility, not a user-facing report unless requested.
3. Use Blender/Rigify with semantic rest-basis conversion and original bone lengths. Map bones explicitly, normalize quaternions, enforce sign continuity, handle hips/root separately, and correct scale/axis. For custom anatomy use original species-specific rigs, mocap or authored clips; no stretching, human-pose estimates or unapproved substitution.
4. Use ProtoMotions/MimicKit only for cases needing a learned physics policy; validate in their native simulator. For browser playback use the existing game's physics (Rapier or approved existing solver) as sole root-position owner. Retarget the baked policy output, not an additional game physics simulation. Maintain real foot/hand contacts, joint limits, ballistic jumps, attack event timing, weapon grip and no penetration.
5. Export animation-only glTF tracks or GLB with original rig IDs; use existing ACL/Ozz or glTF pipeline only when actual compression/parity is verified. Maintain original clip IDs, length, key times, and events. Do not ship Python/CUDA or model weights in mobile HTML by default. Browser motion matching uses authorized baked clips; use optional neural runtime only with measured latency/memory and correct backend. Choose CPU or GPU by measurement, not brand.
6. Combine runtime motion matching, gait phase and inertialized transitions with existing HYBRID simulation clock. Near NPCs get foot IK; distant NPCs reduce pose update rate, preserve root motion and gameplay event times. ATLAS shares clip data per rig, LITHIUM handles visibility/LOD and frees resources. No neural inference in render loop unless frame budget was proven. Preserve original game controls and offline mode.

## Shared motion contract v1
Producer returns JSON manifest plus real skeletal tracks in GLB or a documented binary format:
- rigId, skeletonHash, clipId, action, species, sourceCommit, weightsHash (or null), seed, durationSec, fps, metersPerUnit, coordinateSystem, rootMode (in-place or extracted), licenseRecords.
- normalized timestamped local joint rotations; translations only where permitted; root trajectory separate; named contacts with start/end time and world anchor; gameplay events with exact seconds; original asset hashes.
- authorized source motions, code, weights, output terms and attribution independently recorded. If any permission unknown, reject export for commercial use.
Consumer validates skeleton identity, finite samples, unit quaternions, monotonically increasing key times, action coverage, and matching event times before loading. Root mode is chosen once; physics displacement must not be applied twice. At least two consecutive complete cycles per gait; play original fallback if no valid candidate. For 2D/2.5D export complete new authorized frames only through the existing frame-by-frame pipeline.

## Browser matching
Use current physical velocity, target local trajectory at future horizons, gait phase, facing and contact mask. Normalize each feature by database mean/std (nonzero floor); weighted squared distance with hard species/rig/action/contact constraints. Search within approved clips, prefer temporal continuation, switch only with hysteresis and minimum dwell. Never reset phase each frame. Align root-facing without changing physics root; inertialize residual local rotations/velocities and decay them; lock stance feet with world-space IK. Keep distinct idle/walk/run/jump/attack/hit/death states; transitions cannot skip gameplay events. The companion browser-matcher.mjs is an original baseline selector, not a neural model, skeletal player or upstream port.

## Completion gates
Native inference must produce real motion files; retargeting must preserve silhouette and original model; playback must show actual actions in the target game. Use solid-motion-guard thresholds (stance drift <=3% of measured stride, no broken joints/penetration, single contact damage event). Compare original/after with same rig, camera and action, record actual frame time and memory on target mobile. Reject regressions and keep prior build. Use correct creature-specific gait validation. If native runtime or model weights unavailable, mark producer unverified; do not call a source link or selector an integration. No release before owner approval and required checks.

## First vertical slices
A: executable native MotionBricks.cpp inference + own authorized rig + one transition, or official ONNX/Python if native backend fails. B: retarget and bake three approved idle/walk/run clips; match transitions in target renderer. C: foot/hand contacts, obstacle/jump/attack. D: Kimodo and ARDY separately proven, then physics policy in ProtoMotions/MimicKit. E: species-specific motion and LOD; validate actual mobile build. F: remaining research sources only where distinct value and permissions justify integration. Never claim all sources integrated until executed and accepted individually.

## Contact-aware browser gait adapter (candidate)
`phase-gait.mjs` is the original dependency-free consumer adapter. Use actual post-collision distance per fixed step, measured stride and single canonical phase. Choose the gait from physical speed with hysteresis and minimum dwell; switch at a phase boundary only when the host `canSwitch` confirms the existing contact annotations. Preserve authored frames and the existing physics owner. In ASH VEIL adaptive-landing candidate the recovered run and walk poses have opposite half-cycle origins: map run phase by +0.5 and allow switching only between matching nonzero foot masks. Do not apply this offset to unrelated rigs without measurement. This selects complete original frames; it neither synthesizes motion nor proves planted foot drift, skeletal IK, native Godot parity or neural inference. Candidate verified in offline Chromium via injected HTML; file:// policy and real iPhone verification remain open.
