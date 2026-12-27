# Connect the existing META AI MODEL ROUTER, no duplicate dispatcher

The owner separately created `meta-ai-model-router/router.mjs` (v0.2). This module imports that exact owner router from the caller, not a competing registry. We added two distinctions:
- Static model transport selection is verified from *real source/decoded/packed files* and prior native dimension/silhouette evidence; it reports bytes and exactness, never an invented game FPS or artistry score.
- Whole-scene/model selection delegates to the existing router, only context-matched physical-device game metrics can qualify. Missing/unknown metrics remain unknown; asset fidelity is not game-art quality. No paid API, no automatic new model selection without actual evidence, no MCP claim.

Run on the existing W18 staging proof:
```
node test-evidence.mjs /path/to/route /path/to/meta-ai-model-router/router.mjs verified-evidence.json
```
Actual result selects Atlas exact-shared 18,181,376 → 6,575,690 bytes (63.83% smaller); exact three decoded original files and prior native evidence. Original router rejects asset-only evidence for game FPS. Three negative cases and one explicit synthetic WebGL counter contract test pass; actual WebGL frame probe is pending. The WebGL helper is opt-in, reads actual renderer.info, preserves autoReset, and distinguishes CPU submit time, counters, memory counts from GPU bytes or physical hardware FPS. Source guides are in SOURCES.json; Horror video reference matrix in HORROR-REFERENCE.md, with existing canonical profile.
