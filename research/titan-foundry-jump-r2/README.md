# Foundry jump and trusted-touch repair R2

Source-only extension of the Industrial Titan pair implementation in `research/multilegged-other-sources-r1/titan` (draft #563). Retain the original owner assets, exact prior four actions and original renderer. The accepted offline Foundry viewer contains two models (4/6 legs), no additional meshes. The original private HTML is exactly recoverable by reversing the scoped source substitutions; no source model or packed bundle is in this directory.

## Actual accepted insertion fragments

- `jump-timeline.mjs` contains the exact accepted jump formulas, with an export statement added for independent reuse. Vertical in-place jump: planted anticipation, extension, ballistic flight from 0.43–1.05 s, articulated leg tuck, planted landing and recovery, duration 1.55 s. Integrate only into the jump branch of the existing calibrated IK pose solver; preserve every old branch and source head, mesh and material. Do not move an entire rigid actor and call it jump. Add `jump` to the permitted controls and retain existing source floor geometry.
- `touch-buttons.js` is the exact accepted insertion fragment. It assumes one `#controls` element and pre-existing button `onclick` handlers; install once after those handlers. For primary touch only, activate the same existing action once on valid pointerup (same button, movement at most 10 CSS pixels, monotonic elapsed time at most 700 ms). Suppress matching synthetic touch click within 700 ms; do not intercept keyboard/mouse clicks or treat a drag/cancel as a tap. This addresses a real missing-click case after captured canvas orbit, not a general input replacement.

## Gate and rollback

Native fixed-camera source-vs-recovered browser checks in two orientations: 16 exact old image/joint pairs; 40 distinct jump samples, no floor penetration in measured legs, apex minimum sole clearance ~0.168 source units, exact 0/1.55 s return, trusted touch orbit/reset and separate drag/pause/keyboard negatives. Loader fallback, corruption-before-first-frame and disabled-JavaScript banner were checked. The negative control harness was corrected when its initial evaluation itself invoked returned onclick; counts in the receipt are from the corrected actual trusted-input test. No hardware/iPhone or full collision claim. New asset pairs must independently repeat these measurements; if rejected preserve original output. The earlier in-memory GLB clip append was not durably saved and is not a release.

See `receipt.json` for the exact accepted artifact and private proof digests. This repository contains only reusable authored fragments and non-sensitive QA summary, never owner asset binaries or protected media. Browser acceptance does not establish artistic acceptance.
