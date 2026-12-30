# FluidForge R1 → Tide4: local GPU wave heightfield
Actual MIT AlfonsoPrograms/FluidForge pin e210d8af5fa526a2b36e848fae939719b897a02a,
7 exact Git blobs in vendor/. The implemented reference is FFWaveSolverCS.usf:
5-point Laplacian, velocity advance, damping, new height, cosine radial impulse
and reflective old-state boundary. Source CPU FFWaveGrid.cpp is in-place and
injects before a step; source GPU shader has mutable velocity boundary race.
This deterministic adaptation uses old H and V for all neighbours, two float
ping-pong targets. It does not claim original CPU algorithm identical.
The real original CPU source compiled using minimal C++ UE type shim; with the
same adapted grid/coefficients and source-specific injection order, it reached
996 clamped height cells by tick256. The adopted simultaneous reference at
CFL .15 had no clamps in 2048 steps, bounded energy and stable decay. This is
a scoped parameter test, not blanket judgement about upstream configurations.
The initial native shader cosine had cross-GPU numerical drift; integer-grid
cosine falloff LUT uses original expression offline, exact float32 values.
Actual Three.js r185.1 MIT GPUComputationRenderer, 128×128, dt=1/64, dx=.25m,
speed2.4m/s, K92.16, damping.995, 2 RGBA32F targets total524288 bytes, static
falloff LUT7540 bytes. Seven GPU checkpoints per orientation, all32768 H/V
scalar comparisons; max height error2.52e-8, max velocity3.43e-7. No clamps
or per-frame GPU readback. CPU independ. source comparison and config
negative guards retained. On missing EXT_color_buffer_float retains original
water without allocating ripple targets (actual function CPU stub test).
Tide integration using real pinned source water shader: one compute tick before
mirror, refraction and main pass; no draw-time mutation. Bilinear height and
analytic derivative (four taps in active local domain). Depth tint, Fresnel,
original mirror/refraction/specular share the changed normal. Optional local
foam crest from same field, not a prerecorded or analytic fake ring.
Actual hull geometry vertices, source relative motion to Gerstner surface
queue bounded impulses; trusted primary tap intersects actual water surface
approximately, rejects dry ground or nearest hull ray. Drag/pinch controls
are not replaced. No full fluid advection, no two-way buoyancy, no collision
solver or physical mobile claim. No new audio. Water trail from lateral motion,
owner-game integration and full six-effect HDR completion remain open.
Actual standalone release 242258 B, exact Base91+Zopfli GZIP, source R3 OFF /
reOFF and ON/reON pixel exact, both native orientations, actual touch, drag,
and original lights. Daylight reflection/refraction interactions positive
both; Bloom positive landscape, zero portrait and night/spark factorial, so
do not claim universal Bloom synergy. Existing scene and source sparks
preserved. Source donor is Tideline MIT, not user's proprietary art.
