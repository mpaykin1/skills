# A02 R19 — selected paving physical channel isolation, scoped diagnostic

Astra 6.2 ran an actual 2^3 (albedo/normal/ORM) channel factorial in the
existing selected paving inspection on exact corrected R19. All three
all-high cases reproduced historical HQ PNG and RGBA exactly; all three
all-low cases reproduced historical Compact, and original hero, OFF/reON
and inspection returns were exact. 34 native captures, no JS/HTTP/GL errors.
This does not rerun the nine world optical masks.

Normal resolution is causally isolated in the actual selected-plate render:
macro SSIM 0.97765455 -> 0.99820906 when only the 768 normal is substituted;
p95 max-channel RGB 9 -> 1, MSE -98.7744%, factorial Shapley normal 98.86455%.
Top and ordinary side likewise improve. The 3:2 area-resampled 512 normal
is a smaller same-storage alternative (macro SSIM 0.98659734, p95 7), not as
strong as the exact high normal. The two generic modules and their fixture
tests reproduce the actual area-resample result, including streaming height
rows; no private source textures, screenshots or scene code are included.

Next bounded candidate: leave C and ORM at 512 and generate the exact 768
normal only for the existing shared slab group. Verify extra 1,310,720 B
base storage plus mip/upload and worker time; do not assume a speed gain.
Run all nine frozen world masks, exact OFF/reON, old W05 disabled-transmission
negative unchanged until separately resolved, actual near/far/motion and
source-geometry parity, before any criterion or delivery. Full Q08, art and
physical mobile remain HOLD. Canonical count 10/85 retained; no production
release or artist approval.
