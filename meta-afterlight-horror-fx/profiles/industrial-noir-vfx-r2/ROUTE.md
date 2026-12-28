# Industrial Noir: reusable, strictly visual VFX route

Use for original/authorized game scenes after model and art-direction checks. The visual system does not implement weapons, physical explosives, damage or sound. Do not derive or recreate restricted assets. Keep the actual scene and its source files immutable; use a separate candidate.

- Pass real world coordinates and explicit authorized visual anchor IDs to IndustrialVFXTimeline. Anchor should be on a real source triangle (ray hit and barycentric coordinates), not a proxy primitive. The source adapter owns that proof.
- Seven seeded visual families: distantFlash, rollingFire, cascadingSparks, lingeringSmoke, emissiveMotes, fogLightPulse, secondaryEmberBloom. Variations include local light, heat-like cooling color, rising smoke, wind and spark/mote streaks. Stylized shader volume integration is not a real fluid simulation.
- Run one opaque pass, resolve it to the display framebuffer, then draw instanced premultiplied back-to-front particles; supply the actual opaque depth texture and matching near/far, projection and framebuffer resolution. Do not sample an active framebuffer attachment while writing to it. Bind a valid unrelated texture even if a static branch would not sample the texture.
- In a WebGL2 raw host, element-array buffer binding is VAO state. Always unbind the previous VAO before creating/loading unrelated element arrays; bind the intended VAO and intended element buffer explicitly when configuring it. A count alone is not proof that drawElements succeeded.
- Preserve source textures and topology, bound particle/light counts; use one local emitter light per event budget and do not use global brightness manipulation. Verify opaque depth clipping with a positive and negative synthetic test. No extra UI or audio.
- Test all effects at several real native times/angles; off→on→off must recover the identical scene at the same time/camera. Check distinct flame, sparks and smoke visually with real renders, not counts alone. Nothing passes physical iPhone performance unless tested on actual device.
- Original project validation before delivery: offline cold landscape and portrait, native GPU/JS/HTTP errors empty, real triangle hit via pointer, orbit/zoom, exact return to scene time/camera; preserve exact source bytes and avoid adding proxy/primitive buildings.
- Atlas Lithium: do not degrade existing geometry/motion/texture simply to hit size; verify actual renders at near/mid/far. Prefer exact transport or source-derived geometry reuse. Carry rights/source provenance and keep private generated GLBs/textures/video references private until commercial/publication rights established.

## Evidence and replay

1. `node industrial-vfx.test.mjs` — 15 numerical tests; seven visual families, deterministic timelines, budget, invalid anchor negatives, packing, motion, visibility and reduced-motion guards.
2. `node host-adapter.test.mjs` — Three.js host API test; install/pin compatible Three.js 0.160.x in isolated test directory. CPU geometry/lifecycle only.
3. `python native-egl-vfx.py` — actual synthetic calibration on Mesa llvmpipe GLES3; requires Python NumPy/Pillow and system EGL/GLES. Included native-cases.json contains only reproducible synthetic inputs, not any private project asset, coordinates or render. Native 23-frame receipt includes actual depth-positive/negative evidence.
4. Main scene integration: final actual native desktop software WebGL2, two orientations/15 frames; 7 families sampled, 0 JS/GL/HTTP errors; actual source triangle tap/orbit/exact return. A real EBO-binding regression was caught and repaired; shader depth calibration independently audited. This is evidence of the integration route, not a device FPS or artistic parity claim.
