# Static instance batches + lossless HTML packing (Claywood R4)
Use source-preserving audits, not a replacement animation system. The actual
original scene used fixed-step 60 Hz motion and intentionally 12 Hz clay poses;
the static-matrix optimization does not change either. Identify every mutable
root and ancestor (including effects, particles, selection, actor, moving props,
wind and runtime rebuilds). Update world matrices before batching. Only skip a
batch proven wholly static after its first matrix upload; mixed batches remain
dynamic. Invalidate on any actual transform change or rebuild. Never skip blindly.
The reusable JS helper includes explicit invalidation and a 60-step exact
reference test; it is an adaptation of the tested scene optimization, not a claim
that all games have the same static eligibility. Native evidence is for exact
Claywood4 and its source-preserving scene patch.
Use actual native libzopfli (https://github.com/google/zopfli, Apache-2.0) as
an optional offline GZIP producer. Eight iterations, integer bytes and CRC
checked. Exact decoded bytes were preserved; no browser Zopfli dependency,
no new network requests. DecompressionStream('gzip') and existing Base91
envelope unchanged. Preserve previous file separately. One original source
artifact (Claymation MIT, Three.js MIT) tested: R3 227,278 B; R4 220,508 B
despite 15 original SDF flowers with three palettes. Original motion and pixels
exact with new details OFF; optimized vs legacy-all-updates exact in both
orientations. Two static batches skipped 949 matrix updates over 14 frames;
new flowers add 12 draw calls. No physical iPhone or FPS claim. See receipt.
