# Protected independent phalange phase compositor (generic source-only)

Use for physically localized independent finger gestures when genuine source geometry, source-connected moving regions and exact source welds are available. This module is engine-agnostic and does not contain an owner's model, anatomy coordinates, masks, textures, artwork, HTML or private data. It complements the Time skill's prior R26/R30/R32 analytic arc route: it does not create source anatomy or claim a new game implementation.

## Runtime contract

`prepareProtectedPhalanges({rest,indices,weld,protectedWelds,tracks})` requires exact local authorized Float32 source positions, indexed triangles, exact weld identity, explicit protected weld identities, and non-overlapping source-derived tracks. Each track supplies its integer `phaseCount`, unique `movingWelds` and absolute Float32 source-weld samples ordered phase→weld→xyz. Phase0 must equal original rest bit-for-bit. Source weld members must have identical position; all source protected regions are immutable. Track overlap, protected contact region selection, bad neutral, invalid typed topology and invalid nonfinite samples reject. Input copies are frozen internally.

The returned `unsafeOfflineCompose(tuple)` is exclusively for offline CPU BVH proof generation, not a production approval. The returned preparation object binds the exact source and exact sample streams with canonical SHA-256 digests. The host runs genuine Blender BVHTree actual triangles and stable source pair IDs, checks actual crossing vs a disjoint overlapping-AABB negative, excludes only triangle pairs sharing a verified welded source vertex, retains baseline pre-existing pairs, checks actual edge strains (<=7.1%), no new degeneracy or flips, affected face area ratio 0.9–1.1, face normal cosine>=0.9, exact pins and exact welds. A trusted reviewed receipt lists allowed discrete tuples and exact source/track digests. Neither SHA nor schema validation is an authenticity signature for untrusted receipts. Never issue a certificate from a predicted contact bound, a claimed count, AABB alone, or an unrelated source.

`validateCertificate(receipt)` yields the runtime whitelist. `compose(tuple)` and `composeInto(tuple, output)` accept only the integer tuples actually certified by the offline proof. Noninteger phases, uncertified combinations, digest/limit mismatch, altered source or invalid receipt reject. `composeInto` reuses a caller-provided buffer and initializes it from exact immutable source before writing sparse active roots; it does not allocate a new full result buffer. Production must only expose the validated runtime object, never `unsafeOfflineCompose`. No inferred between-sample collision safety; continuous swept-path certification remains separate. Independent tracks do not imply arbitrary simultaneous phases; certify the actual product domain or refuse unverified tuples.

## Reproduction on synthetic geometry only

```bash
node synthetic-fixture.mjs
blender -b --python verify-synthetic-bvh.py
node test-synthetic.mjs
```

The fixture is two authored synthetic beam-like appendages plus an entirely protected separate component, not a model of an owner character. Actual Blender 4.3.2 BVH tested 25 independent phase tuples; 9 pass every gate, 16 reject (6 with genuine new disjoint source-triangle intersections; others include face normal/area guards). Node runtime accepts only those 9 and rejects all 16, rejects malformed input and certificate cases, preserves the protected component and returns exact neutral. Synthetic geometry is intentionally simple; this does not prove any particular real hand, renderer, game, or phone FPS. Source animation proof in owner-private records is separately governed by the applicable real source and exact SHA.

## Integration

See TIME18-ADAPTER.md before any actual game binding. Preserve previously certified isolated ring/middle route and earlier rejected index/thumb/wrist work as separate scopes. No modification of Time18 master or game collision clocks in this overlay. Do not promote from a synthetic test, and do not infer real 12Hz or physical iPhone FPS from the authored phase sample rate.
