# Violet Titan quadruped, source-only R2
No owner model bytes, reference photos, private maps, extracted geometry, screenshots, embedded HTML payload, or credentials are included. The owner-supplied meshes are required separately. Scripts reconstruct three models from the exact Violet original vertex/polygon arrays and maps. This is the verified route for an existing asset, not a claim of arbitrary automatic classification.

Requirements: Python 3, NumPy, SciPy, Pillow (only CPU preview), Node 22, Three.js, esbuild, Playwright + Chromium/SwiftShader for optional browser checks. The only third-party code vendored here is Three.js and fflate's notices and fflate licensed decoder fallback. Three.js is imported from the local package, not embedded in source scripts; no CDNs at runtime.

Owner input directory (read-only) contains:
* mountain-17.bin, rootwood-83.bin, foundry-109.bin: exact source Draco payloads (SHA checked in source reports).
* <name>-pos.bin, <name>-normal.bin, <name>-uv.bin, <name>-idx.bin: decoded Float32 arrays (pos/norm 3, UV 2) and UInt32 triangle indexes.
* map0.bin through map3.bin: exact WebP maps: base color, rough/metal, normal, emissive.

Commands in an isolated work directory with local node_modules:

    export VIOLET_SOURCE_DIR=/authorized/extracted/readonly/violet-assets
    python profile.py
    python build.py
    python delta_packet.py
    node packet-proof.mjs
    node audit.mjs
    node motion-parity.mjs
    for row in 'mountain-17 VioletStone2' 'rootwood-83 VioletWood2' 'foundry-109 VioletFoundry2'; do
      set -- $row
      cp "$1-asset.mjs" selected-asset.mjs
      node_modules/.bin/esbuild viewer.mjs --bundle --minify --format=iife --outfile=viewer.js
      python pack.py "$2"
    done
    python native-r2.py

The baseline assets are generated only in baseline/, the lossless compressed assets in the current directory; original inputs remain untouched. Edit only executable_path for local Chromium installation.
Browser receipt should have each of the 5 actions in both orientations, zero GL/page/network errors, orbit & reset, fallback ready and damaged-pack failure before rendering. CPU does not demonstrate real GPU or iPhone performance. Report all limitation boundaries including untreated body self-intersections; original biped remains intact. Verify author approval separately.
