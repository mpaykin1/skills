# META Frame Warp R1 — camera-only reprojection (experimental HOLD)

This implementation uses current camera matrices and a previously rendered color/depth pair to present a world layer from the current view. It **does not create an extra simulation frame or new object pose**. World time and dynamic actors are not inferred from an image. The reference owner-host runs on Time18's actual terrain and architecture through the existing WebGL2 opaque scene pass, and invokes the original atmosphere, effects, FX and both hands at the camera used for output. The complete old owner runtime and assets are not part of this source package.

## Integration contract
- Use createFrameWarp(gl) with an actual prior RGBA8 + DEPTH_COMPONENT24 framebuffer produced at a known pose. capture copies both to independent textures. Pass matrix and inverse matrix for that exact render, the eye, spatial world revision and observed timestamp.
- For a latest compatible pose call reproject with its matrices, eye, stamp and current comparable world revision. The function accepts only a valid bounded reprojection with zero uncertain pixels. **A false return MUST be followed by a normal full current-view renderer into the target; do not present the rejected image.** Raw diagnostic mode must never be selected by gameplay.
- Source overscan 1.12 permitted the 2° test with zero holes at both real capture dimensions; wider projection on the same source raster reduces sampling density. The current projection remains untouched. Pure rotation uses a direction transform; positional warp uses bounded source-depth search, checks target reprojection consistency, and rejects unstable depth edges. Unknown hidden surfaces are not magically recoverable. The validity mask is conservative and not a proof of complete occlusion correctness.
- Changed-world, stale pose (>50ms), out-of-bounds projection, translation >8cm, rotation >4°, reflection-sensitive source and uncertain depth edges all select normal refresh. These pilot thresholds are explicitly limited to this calibration, not production standards.
- Draw all dynamic layers (UI, motion/particles, first-person hands, view-dependent transparency) after reprojection at actual current poses and fresh depth. The source layer must exclude those layers. Mixed reflective source is rejected here.
- Call at a render-pass boundary and explicitly rebind the host's GL framebuffer, viewport, active textures, program, VAO, depth state and blend/scissor/cull state before subsequent draws. This low-level experimental adapter is not a standalone transparent state-restoring post-processing API.

## Native and CPU evidence
See the JSON receipt. Two native orientations, offline, 12 cases each; original frame route exact to adapter full, all five negative cases route to exact full renderer including 3.5cm translation. The raw translated image is intentionally not a release candidate. 11 invalid CPU policy cases rejected. No external network, errors or GL errors sampled.

## Performance gate
Pose age 16.7ms was **an injected test timestamp difference**, not input latency. No physical input-to-photon or VR scanout test occurred. gl.finish wall draw timer reading of 0 is not GPU duration. A synchronous full-buffer validation measured hundreds of milliseconds in SwiftShader and prevented a realtime claim. Next pass: GPU conservative mask reduction and asynchronous query/fence, avoid full readback; validate on real GPU with disjoint timer queries, actual pose timestamps and render-age measurements. Preserve the fallback even if an implementation is faster. Production automated frame skipping is HOLD.

Run node fixture.mjs for deterministic guard checks. Exact native metrics, upstream licences and source fingerprints accompany the code.
