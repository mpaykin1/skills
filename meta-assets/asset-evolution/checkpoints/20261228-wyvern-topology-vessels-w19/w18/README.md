# W18 candidate — exact Meshopt index topology transport

Status: CPU verified only; native browser HOLD until root releases browser slot. Do not promote, publish as accepted, or change GPT/main. MIT Tailfin source and W17 exact recovery unchanged. Inherited source geometry uses original Meshoptimizer 0.25 INDICES compression. For selected streams the source original ordered indices are encoded as TRIANGLES plus original cyclic triangle rotations (2 bit, never winding reversal), and restored to exact original INDICES sequence with the original lane-switch rule. This is not a mesh simplification or new generator. No geometry/material/UV/skin/morph/animation metadata changed.

Run from w18 sibling of exact W17:
```
for n in Ironback Needlewing Crownback Reedclaw; do node encode.mjs "$n"; done
python pack_topology.py
node verify_topology.mjs
../w8/tools/esbuild-local/node_modules/.bin/esbuild offline/runtime.mjs --bundle --format=iife --minify --outfile=offline/runtime.bundle.js
python build.py
node verify_embedded.mjs
```
Only after explicit browser availability: native actual 96 pairs, diagnostic 3288 original 120Hz pose groups and 24 anatomical macro pairs, manual 4 models + cold independent portrait. Scripts in offline; use previous W17 diagnostic bundle (rebuild if absent). Report CPU and native separately. Physical iPhone and full world collision untested.

Exact CPU proof: packed geometry 680455→603638 B; four full HTML 5390435→5299059 B. Entire original compact geometry SHA matches standalone W17 in actual embedded stream decoder; all other model payloads exact. Runtime gzip +613 B; 24 malformed topology controls rejected. Target <500000 B each not met.
