# Violet SOL-VIOLET-05 R3 branch self-contact bridge
Independent candidate on exact owner R2 source. Preserve original donor skeleton, trunk bark, roots, arch, all order1/2 branches, vine paths, materials, shader, camera and protected source files. One narrow improvement only. No owner model, donor arrays, original HTML, reference video, audio, screenshots or private asset bytes in this overlay. The correction table is topology-addressed normalized radial factors and blend parameters; the authorized exact source geometry is required separately.

## Method
Original R2 per-span MeshBVH self-contact audit reproduced exact 245/250/265 static bad spans for source seeds 45173/7/920104; third-order branches were the dominant defect 160/173/195. We targeted only those spans, first trying localized radial contraction around true self-contact witness rings and retaining first ring exact. When that failed, exact AstrobotanyJS MIT adaptive thin() selected source centerline anchors; verified Bloodshot MIT tangent frame transports retained original radial bark profiles and existing ring/index count. Candidate types: local radial-only, source-thinned chord reframe with near-zero or limited centerline blend, conservative straight-chord blend where necessary. Evaluate strict MeshBVH contact, maximize retained radius per ring with bounded searches, then select minimum displaced choice. Exact Astrobotany climbSurface BVH independently tests parent socket inside source parent mesh. Never reposition the first ring. If a narrow centerline adjustment is needed, rigidly translate the original eight attached leaf blades along their exact source ring anchors; leaf shape, indices, grain, flow phase/weight remain unchanged. No new foliage family or post-processing is claimed by this pass.

Contact regression compares actual BVH triangle intersections of every pair touching a changed span, including original joint envelope rules, all static pairs and six source wind phases. One candidate (seed920104 tree11 branch83) introduced an unplanned intersection with branch80. All six tested alternatives still introduced it, so the branch was reverted to exact R2, even though it had passed self-topology. All final changed branches pass self-contact and no new unplanned static, moving, or terrain contact in tested conditions.

## Verified CPU
527/528 offending order3 spans corrected. Full source baseline static self counts 245→85, 250→77, 265→71. Static unplanned pairs 605→602, 625→624, 654→651. Moving affected pair deltas either zero or -1 over all 6 source wind phases, no new IDs. Static terrain touched IDs unchanged. 460/527 centers entirely unchanged and mean max local centerline move 7.23mm, maximum 0.1335m, maximum vertex displacement ~0.1561m. Small local radial factors can reach ~0.42 in strongly folded spans. Protected static/vine vertices: 219480,219234,218340 exactly unchanged, first attachment rings/index/flow exact. 159/140/168 translated leaf blades per seed, max shape error 1.78e-15, original leaf motion exact. All vertices and indices count maintained exactly; 0 invalid index, nonfinite, open edges, degenerate faces or branch connector errors, 72 roots in terrain contact, 1944 root samples per seed, maximum gap 0. V040 still NEEDS_REWORK because remaining self spans/static intersections not fully solved. No artistic or whole-game promotion.

## Owner inputs / reproduction
Read access to exact PR393 source (mpaykin1/skills), pinned head aaca77595ea6868efc474cd48708222076f743aa. Place the following authorized files in original/ from source directory packages/meta-living-engraving-engine/skills/meta-living-engraving-engine/reference/sol-violet-05-r2/ : Violet-Forest-HQ.html, Violet-Forest-Compact.html, forest.js, scene.js, verify.cjs, audit.cjs. All exact input hashes recorded in PROVENANCE.json. Never expose raw owner model or master asset in public overlay. Runtime extracts the authorized donor line directly from HQ and uses source script exact; original source not rewritten. Unsupported random seeds fall back untouched R2 geometry and explicitly report supported=false.

Requirements: Node.js24, Three.js r160, three-mesh-bvh installed alongside existing environment (same independent algorithm used by source collision audit), esbuild 0.25.12, Python3, optional Playwright Chromium/SwiftShader, Pillow/NumPy. Exact AstrobotanyJS source portions under thin.mjs, climb-surface.mjs and src/core/math.js, MIT+THIRD_PARTY notices; prior verified Bloodshot source-derived sweep module reused with its MIT notice.

    node self-baseline.cjs
    node repair2.mjs 45173
    node repair2.mjs 7
    node repair2.mjs 920104
    python reproduce-table.py
    node regression.mjs 45173
    node regression.mjs 7
    node regression.mjs 920104
    node topology-audit.mjs
    node_modules/.bin/esbuild bridge-entry.mjs --bundle --minify --format=iife --outfile=bridge-runtime.js
    python pack-r3.py VioletForest3
    python pack-r3.py VioletForestHQ3
    python extract-old-qa.py
    python native.py
    python strict-native.py

The included final repair-table.json is the accepted finite solution; the temporary generation receipts can contain observed owner branch centers, remain private and must not be redistributed. Native QA frozen PREREG.md before browser execution. User physical iPhone FPS unverified; no native results claim until receipt exists.

Full independent BVH rerun of *every* static candidate span (not just changed spans) reproduced 85/77/71 self-contact counts. Included full-self-r3.mjs and numeric receipt. Exact prior V049 OpenCV headless 4.10.0.84 wheel installed only under /tmp; verified official PyPI digest, no global package changes. Supply this isolated module or equivalent approved local OpenCV to strict-native.py via PYTHONPATH (script prepends /tmp/violet-flow-cv). Full old flow.py source also required in original/ from authorized PR393; native strict script captures actual old motion() sequence for R2/R3 and runs exact source optical flow. No native claim until receipts exist.
