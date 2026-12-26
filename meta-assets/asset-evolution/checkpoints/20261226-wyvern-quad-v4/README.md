# Wyvern quad v4 — candidate
Four profiles, two new clips each: QuadWalk_InPlace and QuadWalk_RootMotion. 109 keys per 1.8 s, 217 interpolated poses. Minimum 3 active supports, max slip 0.059 mm, full mesh ground penetration 0.040 mm. All original optimized buffers preserved. Wing spans reduced 62–66%. Crownback CPU-rendered preview obtained; local membrane stretch up to 3.27x, so NOT quality accepted. Twist/last-digit tuning did not materially improve stretch. Corrective folding and self-collision/dynamic balance remain pending.
Generate: python quad.py WALK.glb RAW.glb OUTPUT.glb.
Restore exact GLB from v3 animated base: python animation_delta.py restore BASE-Walk.glb MODEL-quad.delta.b64 MODEL-Quad.glb.
The four patches are SHA-verified. Complete binaries for the four profiles are embedded in the autonomous gallery in the user asset library; base variants remain subject to earlier checkpoint availability.
