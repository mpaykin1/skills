# A02 R19 anisotropic normal footprint extension

**Production HOLD, strict board 10/85; 75 NEEDS_REWORK.** This is an isolated normal-detail experiment, not a change to the accepted artistic board.

R1 max derivative blend remains the lower bound. Four-to-one anisotropy is the original texture setting; actual source projected Jacobian determines major/minor singular values. Additional detail is permitted by the same .75→1.5 near weight on max(minor,major/4), multiplied by a major-axis guard fading to zero at the exact next base mip boundary of 2 texels per pixel. No hard-coded camera IDs, no changed render masks or validation thresholds, all four shared source holders keep exact original 512 and 768 source normal fields. Both source normal texture samplers and retained old chain are still required, so no claimed speed gain. New extra shader arithmetic only. Original 512 sampling branch and rollback unchanged.

The source/CPU diagnostic recreated the actual selected floor plate by native ray recipe and exactly matched the earlier inspection distance. CPU repeat/mip approximation on the original map channels predicted macro normalized RGB normal-vector RMS error −28.4% relative to prior footprint path. This is a source sampling estimate, not actual scene screenshot SSIM or native driver quality.

## Native
- 9 frozen source masks: 9/9; exact re-enable 9/9. Source OFF/return verified. W05 transfer-disabled cross-build residual: 53 pixels / 34 at ≥3 / max29; signed max difference to original 0, support XOR 0. Existing non-zero cross-build residual still HOLD.
- Portrait macro against real HQ: 512=0.97765455, all768=0.99820906, #564 R1=0.98732944, proposed anisotropic **0.99268540**. P95 max-RGB respectively 9, 1, 6, 3.
- C24 first sparse temporal IoU: legacy 0.81553398, all768 0.80582524, R1 0.81553398, new 0.81553398. Exact signed temporal fields: True; all nine fixed native PNG/RGBA phase hashes exact: True.
- Physical captures: 13 portrait, 36 landscape, 1 ordinary no-query; ordinary frame equals diagnostic hero: True. Chromium WebGL2 SwiftShader, not measured mobile hardware or artist acceptance.
- New private file 518,708 bytes, +340 versus #564; SHA e91cc766e13163228f37c7d2eeb49cb422faf891bb1d29e5c39e982871538d28. Keep original source variants unchanged.

| Historical phase | Exact native PNG / RGBA | R2 vs HQ SSIM |
| --- | --- | --- |
| far-hero-1.15 | True / True | 0.99757746 |
| far-hero-1.65 | True / True | 0.99759871 |
| far-hero-2.15 | True / True | 0.99759626 |
| near-c24-guide-1.15 | True / True | 0.99998283 |
| near-c24-guide-1.65 | True / True | 0.99998431 |
| near-c24-guide-2.15 | True / True | 0.99998345 |
| near-c13-frame-1.15 | True / True | 0.99786752 |
| near-c13-frame-1.65 | True / True | 0.99786752 |
| near-c13-frame-2.15 | True / True | 0.99786752 |

The module and fixture can be used with pinned three@0.160.0. Run node test-footprint.mjs in this directory. No private render screenshots, source maps or playable scene in this source package.
