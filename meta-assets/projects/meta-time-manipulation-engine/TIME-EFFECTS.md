# Time-effects catalogue and implementation ledger (R1)
## Source-based mechanics, not source IP
- FPP / Causality Paradox, MIT, eecf52584ef74dffe6dc9850262fcaa8c85c0606: first-person puzzle rooms; record actions, replay past self, use past self to operate switches and solve simultaneous-action routes. Translucent ghost provenance in code. Do not copy room layout, models or game art. Target: echo replay of actual player input, unique timeline identities and no event duplication.
- Time Fall, UPL-1.0, f4d2a720a3d2f649b33010345cc937d0ef0feb19: freeze, slow, time travel, temporally dependent leap and alternate level availability; restore player position during scene switch. Target: stop/slow/accelerate scoped clock, original architecture with independently changing states, past/future switch with safe player pose.
- GodotTimeRewinderPlugin, MIT, c2e21ad800a9a5dd89f2db4c5604a9e715a0d8f0: track arbitrary properties and bounded rewind; reversibility, per-object modes.
- GodotTimeRewinderDelta, MIT, 328aa57b672828df97eee8880221e92d97ebe425: physics-step history, timed periodic keyframes and quantized deltas; disables processing when applying recorded values. Our own core uses lossless byte XOR and transactional exact restore, actual host validates collisions; no claim original quantization is lossless.
- Entwined Time, MIT, d8c731b7d619e63e811d3723b2622da3e84161bd [GameLogic.gd](https://github.com/Patashu/Entwined-Time/blob/d8c731b7d619e63e811d3723b2622da3e84161bd/GameLogic.gd), blob dbb4abbd59130c28a94cca21b87191746b60ae51; [TimeBubble.gd](https://github.com/Patashu/Entwined-Time/blob/d8c731b7d619e63e811d3723b2622da3e84161bd/TimeBubble.gd), blob ccea04d10e146de82fa0329dbd1d9a5865787ad0. Real source carries heavy/light separate turns/undo buffers, meta undo, locked turns, timeless/undo immunity, time bubbles, undo trail ghosts, replay turn scrub, colorblind labels and phase walls. Target: simultaneous independent time streams, immune objects, rewindable events, mode-readable local material/state. No source code copied, no image/music assets retrieved. Preserve individual license/attribution if later code reuses.
- Doom 3 GPL engine: per-light material interaction and geometric shadows studied separately, no direct time mechanic and no GPL code copied. Endgame Singularity unrelated.

## Two exact requested models
User 17:04 explicitly selected **Sci-Fi Robo Hand** by darklord3d and **SciFi Hand Glove** by neshallads. Official API both isDownloadable:true, CC BY 4.0, commercial allowed with attribution, zero published animation clips, 454,848 / 563,232 source-listed triangles respectively. Both exact original 2K GLBs acquired through official authorized download; their embedded CC BY 4.0 and absence of skins/clips confirmed. See exact-hand-adapter-r2/ATTRIBUTION.md. Do not substitute. Maintain name/author/link/license credit for each as part of offline HTML credits metadata, author not us. Individually inspect, optimize Atlas Lithium, source compatible official motion, collision/hand pose gating, no fake bend. Independently build raw WebGL2 hand adapter on CC0 test mesh, not claim requested two models integrated.

## Original game actions (scopes)
- Left (Sci-Fi Robo Hand): reverse/restore target, stop target, slow selected zone, past echo (if actual recorded history exists).
- Right (SciFi Hand Glove): accelerate/age target, forward known state, release/freeze-toggle interaction, future phase (if actual second state exists).
Controls need to be real keyboard and pointer/touch without menu; each visible hand action matches its actual target state. No global shader-only fake. Use visibly distinct motion and VFX with source-state validation, not merely different hues. Both hand styles retain original source licence and appearance, only compatible optimization and original temporal effects.

| ID | Direction | Status |
|---|---|---|
| T01 | Local reverse / reconstruct bridge and advance destroyed state, real traversal | NATIVE_SCOPED_PASS R3 |
| T02 | Stop, slow, accelerate independent zones | CPU_CORE_PASS, R4 NATIVE_SCOPED local FX (visual visibility HOLD) |
| T03 | Accelerated aging of real materials/geometry, reversible | PLAN_ONLY |
| T04 | Past/future one location, safe state transaction | PLAN_ONLY |
| T05 | Past-self echo with replay and real puzzle contact | CPU input history, world mechanic PLAN_ONLY |
| T06 | Nested/independent scoped time and time-immune objects, temporal gates | CPU core disjoint zones PASS, game PLAN_ONLY |
| T07 | Whole state physics/animation/FX/events lifetimes, exact branch and repeat | CPU scoped PASS, bridge runtime local scoped PASS, general scene HOLD |

Additional source-informed candidates: rewind scrub and step-through, checkpoint replay, separate action timelines, synced temporal phase walls, reversible spawn/despawn, local time trails, immune items, directional moving debris, frozen rain particles, relative clock puzzle. These are proposals, not complete implementations. Never count a feature or art bar as PASS until real native proof with actual input, source and candidate, and safe collision/return. Preserve all prior game mechanics. First priority is integrating both exact hands (now acquired; scoped material and rigid laboratory proof) and two real effects in one route. Full skeletal animation, city integration, end-device quality remain HOLD.
