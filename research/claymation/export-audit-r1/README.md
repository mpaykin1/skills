# Claymation export audit R1 (independent META QA)

This is not the META animation skill and does not replace the other development chat.
It independently tests the pinned MIT upstream Claymation 1.7.0 exporter:
https://github.com/fournarin/claymation/tree/426f589ec2548d68249477cab53ce7ce62e4114b.
`clayexport.mjs` is the unchanged upstream blob 9802fc0f8050a71693611ecf4c58b7df8eea770f and LICENSE accompanies it.

Actual CPU Node 24.24.0; Three revision 185 (0.185.1 core build used in META Tide; r185 exact addon blobs):
- GLTFExporter ab3bb954be245a05c54489d8e64c580e3dadf8d1
- GLTFLoader 91629ef9f7a39b11180acb7459701eccc6cd3aa0
- BufferGeometryUtils 4e1221c238634f36110688a6b309d1686f1834b4
- SkeletonUtils 836c2e2bf2be3c5c5fd6b65ed260f84b3d589258

A synthetic actor with translation, rotation, articulated part height, visibility and independent CPU vertex deformation was sampled at 12 Hz for 2 s and exported with upstream toGLB. The resulting GLB was loaded through GLTFLoader, moved by the real AnimationMixer and tested at 24 off-key sample times. 96 transform/visibility comparisons pass with maximum absolute error 2.385e-8; STEP interpolation and time-wrap are verified. The 24/24 vertex deformation values are NOT retained and the GLB has no weights animation. This is a deliberately exercised source limitation, not a claim of a defect in glTF. Upstream also explicitly does not export shader prints/boil, so live clay rendering and exported asset are distinct products.

Reproduce using Node 22+ and a complete Three 0.185.1 install (verify addon/core hashes for exact replication); run `node audit.mjs`. Diagnostic GLB and receipt generated locally. Do not ship this synthetic GLB as a character. Real gameplay tests, source authentic shape, contacts, actual render, official Khronos validator, visual assessment, mobile performance and shader/morph preservation remain open. No claim of QA PASS for a user's game. When needed, test fixed topology morph target sampling separately or use the original CPU/GPU deformation in live WebGL. Gameplay physics must remain continuous separately from 12 Hz stylized presentation. Never use frame-skipping as a blanket animation repair.
