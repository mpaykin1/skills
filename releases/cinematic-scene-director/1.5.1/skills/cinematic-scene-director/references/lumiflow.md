# LumiFlow external lighting source
Upstream https://github.com/ProductViz/LumiFlow (GPL-3.0), release https://github.com/ProductViz/LumiFlow/releases/tag/v1.0.0. Use the real release in Blender 4.2–4.5; its interactive UI requires OpenGL. Do not assume a supported headless template API. The package does not redistribute addon source.

On a separate copy of the directed scene, enable the addon, select the same focus, use its documented Smart Light & Template menu (Ctrl+Shift+A) in the viewport and choose a suitable cinematic/environment template. Prefer globally assigned lights and three plain, unparented AREA lights. Save each variant as a new .blend. If necessary, adapt the rig deliberately and record that it is adapted. Record the exact names of the three lights and the actual release/template name. The authoring agent should perform these steps when it has authorized UI access; do not require the user to do routine work. No fake templates if UI unavailable.

Rig manifest JSON (example names must be replaced with actual object names):
```json
[{"scene":"noir.blend","release":"v1.0.0","template":"actual selected template name","roles":{"Key":"actual key name","Fill":"actual fill name","Rim":"actual rim name"}}]
```
Paths relative to manifest. Use same coordinates and focus as directed.blend; separate manifest for each Infinigen seed. Pack or resolve textures before comparing copied scenes. Import only mapped light transforms and supported area-light properties, not nodes, linking, extra lights, camera visibility handlers or entire geometry. The manifest records provenance, not a cryptographic attestation.

`python scripts/lumiflow_search.py --scene directed.blend --rigs rigs.json --focus Piano --cameras 'CSD Preview Camera' 'Gameplay Camera' --frames 1 --validation-frames 5 15 --out light-search --budget 12`

For OR-Tools, add `--lumiflow-rigs rigs.json` to the existing layout_optimize.py command. Each layout is evaluated with the same baseline and imported rigs, same camera frames and CPU budget. Each rig is optimized by Nevergrad using BlenderProc passes and OpenCV heuristics. Rejected rigs do not overwrite source. Rectangle and ellipse size_y scales consistently during measurement and application. Compare actual gameplay and visual quality before publishing.

If no compatible rig exists, run the prior workflow without --lumiflow-rigs. Offline Blender/BlenderProc/OR-Tools/Nevergrad must be installed separately. No claims of executed lighting without real renders.
