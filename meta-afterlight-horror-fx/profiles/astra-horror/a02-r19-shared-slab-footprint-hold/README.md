# A02 R19 • shared-slab footprint normal experiment

**HOLD, source only. No change to the canonical 10/85; 75 still need rework. No physical-device or artistic promotion.** Child of #551. No reference images, level/geometry, textures or playable bundle are published in this branch.

## Frozen rule

Texels per screen pixel = `512 * max(length(dFdx(vNormalMapUv)), length(dFdy(vNormalMapUv)))`. Sample both exact source normal textures with their original wrap, repeats, filters and mips. Use the original 768 source at or below 0.75, the original 512 source at or above 1.5, smoothstep in between. Interpolate decoded-equivalent RGB before the original tangent-space strength/TBN; leave geometry, base color, ORM, lighting and optics unchanged. One rule for all views and four shared material holders. Published preregistration SHA-256: `94150753bdb662f7bc9125dff2fedc5d88d4cf6e392b0fc48538298634f81cd2`. No threshold, mask or shot overrides.

## What the actual scene showed

- Frozen mask checks: 9/9, 9/9 byte-exact re-enables, with 9/9 independently recounted on the original native pairs.
- W05, both compared with transmission disabled: 53 pixels any, 34 at least 3, max absolute difference 29; support XOR vs original 0, maximum difference between signed fields 0. Do not mistake the transfer mask for the cross-build negative.
- C24 first sparse-motion pair IoU: original **0.81553398**, #551 all-768 **0.80582524**, footprint **0.81553398**. The original reference is unchanged. All nine selected landscape phase captures (far, C24 and C13) have the exact historical Compact PNG and RGBA hashes; the old sparse motion response is restored, not improved over that original.
- Portrait close macro to HQ, SSIM: original 0.97765455, #551 0.99820906, footprint **0.98732944**. P95 RGB max-channel error: 9 / 1 / 6 respectively. Of 138769 macro pixels on which endpoint renders differ, 57976 exactly match high and 56099 exactly match low.
- Unique canonical captures: portrait 13, landscape 36, default 1; the no-QA frame matches the debug hero: **True**. Native Chromium WebGL2 on SwiftShader, not an iPhone/GPU performance measurement. No captured GL errors, JavaScript errors or HTTP requests. Original Compact, prior all-768 candidate and HQ remain independent and unchanged.
- Private standalone candidate: 518,368 B (+844 vs #551), SHA `0497ca3d2bf327416612059a1348bdd6ac8423888dcdcf4b37b38365c32a3b36`. Cost versus a single all-high path: a second normal sampler and retained 512 RGBA8 texture (1,398,100 B full mip chain). No framerate improvement is claimed.

Landscape checks were split at an operator checkpoint to hand the browser back for another project: 26 saved PNGs from the first and 11 from the second cold start, 36 unique canonical frames. The duplicate hero matched exactly; a phase stored as a hash only in the first session was recaptured exactly in the second. The original normal, color, ORM and source geometry receipts also matched. This is not presented as a single unbroken browser recording.

A first implementation used two different program/uniform layouts and was rejected by the real native re-enable test (109,139 RGB pixels differed, maximum component error 188). The second uses one live sampler layout and selects the diagnostic 512 branch from the bound normal texture's dimensions. The physical UV-footprint thresholds, masks and camera poses were not changed. Of eight portrait views, 7 improve over the earlier Compact, 1 remain identical by SSIM; 0 beat the previous all-768 SSIM.

### Q08: fixed native frames (SSIM vs HQ)

| View and phase | Original 512 | Prior 768 | Footprint |
| --- | ---: | ---: | ---: |
| far-hero-1.15 | 0.99757746 | 0.99773484 | 0.99757746 |
| far-hero-1.65 | 0.99759871 | 0.99773733 | 0.99759871 |
| far-hero-2.15 | 0.99759626 | 0.99775183 | 0.99759626 |
| near-c24-guide-1.15 | 0.99998283 | 0.99998380 | 0.99998283 |
| near-c24-guide-1.65 | 0.99998431 | 0.99998546 | 0.99998431 |
| near-c24-guide-2.15 | 0.99998345 | 0.99998454 | 0.99998345 |
| near-c13-frame-1.15 | 0.99786752 | 0.99786752 | 0.99786752 |
| near-c13-frame-1.65 | 0.99786752 | 0.99786752 | 0.99786752 |
| near-c13-frame-2.15 | 0.99786752 | 0.99786752 | 0.99786752 |

`footprint-summary.json` includes every fixed portrait view, 9 near/far phases, 6 temporal comparisons, attribution and signed-negative measurements. See `preregister.json` for the exact rule frozen before the first new browser draw. Generic fixture: with three@0.160.0 installed, run `node test-footprint.mjs` in this directory; it verifies composable shader injection, rollback and four rejected invalid cases. No renderer or proprietary scene needed for that synthetic fixture.
