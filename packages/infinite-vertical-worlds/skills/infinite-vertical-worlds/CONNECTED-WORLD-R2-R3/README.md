# Connected World R2/R3: generic source-only optional extension

Additive original architecture and reversible seam/controller adapters for the frozen [Transit R1](../CONNECTED-WORLD-R1/README.md) substrate. Keep R1, all older approved routes, reference scenes, authored renderers, and save data unchanged. The exact authorized reference remains the mandatory visual floor. This directory contains no private reference runtime, worker, texture, screenshot, scene coordinates, host build, or audio. It does not independently reproduce the reference-world demo.

## Integration (actual Three.js r160)

- `hub-art-r2.js`: local vaulted industrial junction, shared mesh batches and two-light pool. R2 original hub only; do not stack it with R3 hub art.
- `transit-art-r2.js`: lift-only counterweight/shoe/rope/shaft-machine overlay. The existing support/controller remains authoritative; update from the same actual state. Reserve exterior envelope for the machinery.
- `connector-art-r2.js`: optional additive vault/gallery/bridge interiors; original support/controller untouched. Detailed chipped masonry, actual vaulted roof, open upper gallery bays, open bridge silhouette and under-deck structure. Reserve both complete 1.8m seam landing regions. Shared source materials must be injected; new warm apertures are separately authored.
- `transit-seam-r3.js`: same metric sleeve shape/attributes at the two sides of a named canonical edge, true lateral taper and directed crossing, proper rigid hub-to-connector pose basis, exact reversible return yaw/pitch/position. Use adapters only with the original R1 support and state. Never call a pose setter to bypass the directed handoff or snap through a narrow opening. This covers procedural hub/connector seam, not arbitrary source-room entry.
- `hub-art-seam-r3.js`: replace the R2 hub art call with the combined sleeveless junction + batched shared sleeve adapter. Do not draw the old and new sleeves together.
- `district-art-r1.js`: optional non-walkable exterior architecture for open horizontal bridge/gallery, three levels of detail, deterministic signed BigInt endpoint/edge plans and canonical return. Primary silhouette geometry is kept across LOD; no additional texture/light or shadow pass. It does not prove a seamless globally embedded metric skyline or permit walking off the original route.

Example API (abbreviated, not a complete host):
```js
const base = META_TRANSIT.createMeshes(THREE, edge, materials.factory);
const seam = META_TRANSIT_SEAM_R3.mountConnectorSleeves(
  THREE, META_TRANSIT, edge, base, materials.factory
);
const controller = META_TRANSIT_SEAM_R3.createController(META_TRANSIT, edge, {from, pose});
const art = edge.type === 'lift'
  ? META_TRANSIT_ART_R2.addLiftArt(THREE, edge, base, {boxUV: materials.applyBoxUV})
  : ['vault','gallery','bridge'].includes(edge.type)
    ? META_CONNECTOR_ART_R2.addConnectorArt(THREE, edge, base, {materials})
    : null;
const district = ['gallery','bridge'].includes(edge.type)
  ? META_DISTRICT_R1.addDistrict(THREE, edge, base, {materials, lod:'near'})
  : null;
// On the original fixed-step controller update:
base.update(controller.state); art?.update?.(controller.state);
// Keep exactly one live renderer for the active scene. On exit:
district?.dispose(); art?.dispose(); seam.dispose(); base.dispose();
```

For the R3 hub:
```js
const hub = META_TRANSIT.createHub(THREE, tile, materials.factory, seed);
const art = META_HUB_ART_SEAM_R3.addCombinedHubArt(
  THREE, hub, materials.factory, META_TRANSIT_SEAM_R3, {lightBudget:2}
);
const hubController = META_TRANSIT_SEAM_R3.createHubController(
  META_TRANSIT, tile, {seed, pose, port}
);
art.update(hubController.state);
```

Material contract: `materials.factory(role,edge)` supplies authorized shared production materials; `materials.material(key)` returns the existing `stone/plaster/pipe/grille/wood/paint/slab` palette; `materials.applyBoxUV(geometry,w,h,d)` uses the project metric UV extent. The synthetic fixture in the portable test is deliberately NOT a production material substitute. Preserve texture/shader/lighting/geometry quality on real project scenes. Three.js r160 is an external MIT dependency, not bundled here.

## Bounded cache and scope

Use canonical signed BigInt keys and keep only active scene plus a bounded set of state receipts. R1 `BoundedCache` supplies a tested max-count eviction policy; do not store unlimited meshes, textures, or live contexts. Disposal of the district/art/seams must not dispose the host-owned shared palette. Portable test exercises synthetic cache capacity 27 and disposal callbacks, not a full host memory profile. The optional public modules are not an assertion that every unrelated private skill has been synced.

## Portable CPU replay

From this directory, install Three r160 separately (`npm install --no-save three@0.160.0`) or set `META_THREE_MODULE` to the exact r160 CommonJS build, then run:
```sh
node test-portable.cjs
```
The included receipt is a real Three r160 synthetic replay: 30 edge type/width fixtures, 60 directed routes and reverse hub mappings, actual seam mesh attribute buffer equality, geometry/raycast support checks, 15 signed exterior deterministic returns and near/far anchored LOD comparisons. No private input or browser is required. Production requires the host's original authorized material sources, actual cold start, art and target devices.

## Scoped private integration evidence (aggregate only, not reproducible from synthetic fixtures)

- R2a native software-browser landscape/portrait: six source/OFF comparisons exact; source remains exact when art is ON. Observed R2 hub art batch: 9 additional draws, 21,704 triangles; observed vault art batch: 6 additional draws, 8,496 triangles. Whole native renderer totals varied by orientation (hub 17–20 calls; vault 97–109 calls). Original visual-floor acceptance, performance and physical iPhone remain HOLD.
- R3 native landscape: actual two-way procedural seam crossing and exact original snapshot return were observed. An independent historical source comparison still has 24 differing pixels with maximum channel delta 1 and zero pixels at delta >=3. That is strict HOLD, not an exact pass. Native R3 portrait, all four source scenes together, whole-world visual floor and physical phone remain unproven. Keep this distinction: same-scope exact return does not erase a separate failed historical comparison.
- Exterior module is CPU-only. Atmosphere/vista and later candidates are deliberately excluded. No claim of native art equivalence or device FPS follows from these generic source modules, receipts, or a successful synthetic replay.
