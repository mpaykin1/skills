# Paired, source-rooted fine grass (R5)

The previous sixteen blades used eight triangles each. This variant places two nonuniform four-triangle ribbons at each of the same sixteen surveyed roots (32 blades, 128 triangles per tuft), preserving the source center mask, matrix, colors, root height corrections, density, and far/morph fallback. The second blade is shorter and bends in a different direction. It is not a second independent terrain sample: both attached roots use the exact same existing source height. Apply growth and wind relative to the original root, then restore the offset and source height in precisely the same shader order as R4. Preserve the original R4 mode independently, and compare at matching poses and cameras.

Use one shared immutable prototype position/normal/UV/root/index attribute set across fine macro geometry views, with distinct per-macro instanced height attributes. Lifetime is collective; individual view disposal while another still uses shared buffers is prohibited. This is a Three r160-compatible geometry-sharing method, not a general renderer resource manager. Do not use this method if ownership/lifetime cannot be established.

Require actual source terrain contact, morphology only when the actual source chunk morph is exactly zero, continuous conservative culling envelope, and independently observed same-camera old/OFF/ON/reON with both orientations. Validate projected blade coverage at fixed root samples, since doubling blade count alone is not a density improvement. CPU sample contact does not prove continuous general collision or full vegetation artwork. Actual phone frame time must be measured separately. No third-party asset, media or music included.

Run the generic deterministic topology and buffer ownership test against the actual existing Three runtime:
```sh
THREE_MODULE=/absolute/path/to/three.cjs node test.mjs
```
