# Humanoit extra skin influences: scoped GNM CPU experiment

Exact MIT original upstream source from azakhary/humanoit commit b802c2a8429c640fa871c23e3491e76a5778f9f4, src/rig/influences.js blob 3b7bbe86ab691d120c3b3e403589487d8c527a41 (unchanged except local filename); pinned copyright notice in LICENSE-Humanoit. No Humanoit models, characters, DNA, presets, SAFE hair or weights. Previous authorized GNM generated body and head recipes are required locally and verified by SHA-256; fixtures are not included.

Use Three.js 0.187.0 for this CPU test (actual installed runtime revision 187, not the previous Humanoit 181.2 experiment). Set up Node module resolution for the runtime and use:
```
python pack-gnm.py /path/to/existing/gnm-meta-pilot/proof /tmp
node test-gnm.mjs /tmp/body-diagnostic.bin /tmp/head-diagnostic.bin
```

The exact source attributes have 37,105 body vertices, 88 deformation joints, 72,748 nonzero influence weights. 544 vertices actually need >4 weights (550 nonzero tail influences, maximum tail mass 6.506%). Upstream adapter restored all tail weights and joint-index arrays exactly, but 4,344 of 296,840 full weight slots changed in first-set normalization: maximum absolute weight error 1.1920928955078125e-7. Extra sets should be retained. This is **not bit-exact all weight preservation**; if exact weight bytes are required, retain sparse original. Second install is a no-op; malformed weights rejected in four independent negative controls. The actual GNM head has only 1–2 influences: upstream adapter correctly does nothing on all 17,821 vertices.

Only CPU numeric diagnostics: controlled per-bone translations, using actual GNM control-bind weighted anchors (NOT body surface vertices or original helper pose motion), produced max deviation 0.177 µm vs direct source sum, while renormalized first-four truncation deviated by up to 1.936 mm in that diagnostic. Source adapter also emits the extra influence shader path into surface/depth/distance strings; compilation not tested. No native visual, glTF roundtrip, articulated animation, game performance or mobile parity claim. Do not apply to production or unusual rigs before returning actual 3D source vertex/pose/shadow and native all-view verification. Preserve complete authored source motions rather than synthesize substitutes.
