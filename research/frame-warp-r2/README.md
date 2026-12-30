# META Frame Warp R2 — exact GPU mask transport and nonblocking proof

**Scoped improvement verified. Production realtime acceptance remains HOLD.** Actual Time18 native owner-scene test; no private owner source, textures, model data or playable bundle distributed here.

R2 keeps the entire R1 reprojection shader and guard prefix byte-exact. It changes only invalid-mask transport and frame acceptance: exact 2×2 GPU summation with neutral padding, integer RGB packing, independent RGBA8 ping-pong render targets, 1×1 PBO readPixels and a fence. Dithering, blending and clipping are disabled for this calculation. All pixels are included, including a single invalid corner and values alpha=254. A mask with nonzero invalid-pixel count is rejected. The source area is limited to uint24 capacity. No full-buffer mask read in runtime.

## Integration
1. Capture a valid prior color/depth framebuffer via createFrameWarp(gl).capture with the camera, time and world revision of the actual source render.
2. Call submit at a controlled render-pass boundary with current target framebuffer, its exact color texture attachment, viewport, current camera matrices/eye, world revision and latest pose timestamp. A result with state=fallback must be handled by the full current renderer.
3. Treat a submitted job as **not accepted**. Poll with current matching state; the zero-timeout fence poll never waits for GPU readiness. Four bytes are retrieved only after signaled. The exact source generation, framebuffer/texture, matrices, dimensions, pose timestamp, world revision and reflection state must still match.
4. If the frame is pending at the presentation decision, discard and **render the complete current view**. If pose plus actual elapsed wall time exceeds the original 50ms cap or the mask is invalid, same fallback. Cancel obsolete jobs before refreshing; never present a stale candidate. No relaxed age or hole thresholds.
5. The evidenceOnly option is diagnostic and **never returns accepted=true** even with a clean mask. The QA host waited on it at a frozen logical camera/clock only to compare native frames, not to claim an interactive deadline.
6. Restore renderer GL pass state as in R1 and draw UI, FX and hand/actor layers freshly after the world layer. Keep dynamic world and reflection fallback guards. No invented frame extrapolation.

## Results
- CPU: 6105 small odd/even/corner masks, 7 uint24 limits, 7 malformed test cases rejected.
- Native generic WebGL2: 32 exact masks, including 131841 invalid pixels. Actual 4 bytes/case; upload format and final PBO call inspected.
- Time18 two orientations: 19 captured cases each, all 12 selected PNG hashes exactly R1; every exact invalid count retained; all five token mismatch cases in both orientations select byte-exact full current renderer. Strict live rotation/translation falls back when the mask is not yet ready. Five other negative cases use normal refresh; world clock, FX and hands preserved.
- Separate linked transport runs verified full renderer and all three evidence frame/opaque hashes in each orientation. 595200→4 and 614400→4 bytes for actual mask transfer; diagnostic QA image dumps remain intentionally separate. Initial native transport instrumentation was not invoked, so its receipt remains HOLD; the linked repeat proves the missing instrumented checks without changing R2 source or any tolerance.
- Tiny PBO retrieval is not an input latency metric. Device driver is SwiftShader software; disjoint-guarded GPU timestamps are observed only there. Fence completion remains well over realtime budget in these measurements. No physical-device, FPS or real input-to-photon improvement claim.

## Next implementation gate
For pure rotation and verified camera/source planes, derive conservative projective-corner coverage from the actual inverse/forward matrices and prove no edit to validity semantics. Test against exact GPU masks; only bypass full reduction if equivalence is established. For depth translation keep conservative GPU mask and real fallback. Avoid allocating/recreating resources on the critical path; compare cold vs warm and hardware timer queries, physical latency from actual input timestamps, and mobile iPhone/GPU behavior. Preserve deadline and stale-state rejection. 

Run node fixture.mjs for CPU tests. For native generic GPU checks run the attached mask-fixture.html via a WebGL2-capable Chromium and invoke await runMaskFixture() (or adapt run-mask-fixture.py to the executable path). The source and both reference licences are included.
