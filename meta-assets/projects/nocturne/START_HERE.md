# NOCTURNE v0.22 — покадровый разворот NPC-02

Latest candidate: `/META ASSETS/nocturne/checkpoints/20261201-v022-turn-atlas/nocturne_unified_22.html`
SHA-256: `65f329e696716d62c48f49f9476781a1862f3cd19f26d296fdec85d606f18748`. Parent: v0.21. All 426 embedded images retained; added 24 poses, 3 WebP atlas pages, 24 full GLB, 24 detail GLB and 24 RGBA stacks (48 slices each). Source archive `nocturne_motion_assets_v022.zip` includes generator and merge/runtime source.

Turn: stationary four-step transition with planted foot and independently rotated shoes; mirrored legacy visual endpoints (2.52 rad, not a physical 180° guarantee). Chromium set_content: 120 simulated seconds, 24 entered turns, 23 completed, no moving turns or JS errors. Exported mesh: 24/24 min Y=0; planted ankle drift <=1.13e-16 model units. Portrait and landscape rendered. Full visual/anatomical acceptance and direct file launch not confirmed.

Next: authored stop/start transitions, full contacts and artistic validation, mesh-accurate collision, lighting/performance, integration with playable v0.6/0.7. Preserve v0.18 last-known-good and all earlier assets. Do not modify main or meta6.

[PROGRESS.json](PROGRESS.json) · [Checkpoint](checkpoints/20261201-v022-turn-atlas.json) · [Runtime](checkpoints/v022/turn-runtime-22.js) · [Generator](checkpoints/v022/turn22.py) · [Merge](checkpoints/v022/merge22.py)
