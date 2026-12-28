# Rebuild and verify original R17 city source
From this directory using exact same pinned Three r160/esbuild and source as R16:
```sh
node city-relief-source-audit.mjs
python build.py
MODE=on node verify-city-depth-native.cjs
MODE=off node verify-city-depth-native.cjs
MODE=reon node verify-city-depth-native.cjs
MODE=hq node verify-city-depth-native.cjs
MODE=portrait node verify-city-depth-native.cjs
python city-depth-qa.py
```
Run one desktop Chromium software-render context at a time. Immutable R16 input is the pinned #407 prior artifact; local hardlink avoids duplicate file. The owner-authorized private frozen reference is required for artistic diagnostic comparison and is intentionally not published. Source material maps procedural, no owner pixels. No physical iPhone/FPS claim.
