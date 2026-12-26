# Native Asset Production (Atlas Lithium / Model Compression)
Read PLAN-RU.md as mandatory architecture. Existing toolchain and source project are authoritative. No new independent optimization engine.
Pilot dependencies: Blender 4.3.2 CPU Cycles, Python with numpy/Pillow/scipy for comparison, exact approved lantern master and templates from existing Engraving W20, official meshoptimizer 0.25.0 Node package; no paid model, no source recreation. On a machine with these inputs:
- blender -b -t 8 -P bake_source_lod.py -- /path/vesper-19-high-head.glb /path/head-templates.json /path/output 1024
- node alternative_lod.cjs /path/head-templates.json /path/alternative.json .8 .002 (install pinned Meshopt 0.25.0 or set MESHOPT_MODULE to existing module directory)
- blender -b -t 8 -P bake_source_lod.py -- /path/vesper-19-high-head.glb /path/alternative.json /path/conservative 2048 .0015 .007 64
- python compare.py /path/output; python compare.py /path/conservative
- python -m unittest -v test_asset_gate.py
Exact high position/normal/UV/index source bytes verified against actual original GLB. Low mesh from source Meshopt; all render modes same camera and neutral studio shader. New UV is experimental; source PBR not transferred. No GLB or game asset was replaced.
Pilot actual results: aggressive 15,468→5,412 triangles (−65.0%), 1K normal PNG 655,023 B; geometric silhouette and baked shading below defaults, reject. Conservative 15,468→13,813 triangles (−10.7%), 2K normal PNG 812,923 B; three neutral silhouettes >=.9986 and low-no-bake SSIM >=.9970, but baked minimum SSIM .9878, worse than flat, plus texture weight. Reject baked production candidate, preserve exact source. Candidate-only next test: full PBR and UV transfer, six-side QA, geometry distance, actual integrated runtime. Actual proof JSONs stored with code. Do not mistake early neutral control for production acceptance.
Official upstream references: https://docs.blender.org/manual/en/5.0/render/cycles/baking.html ; https://github.com/zeux/meshoptimizer ; https://github.com/jpcy/xatlas ; https://github.com/SarahWeiii/CoACD ; https://github.com/KhronosGroup/glTF-Validator ; https://gltf-transform.dev/ .
