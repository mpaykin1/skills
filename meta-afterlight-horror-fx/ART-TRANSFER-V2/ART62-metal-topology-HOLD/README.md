# ART62 · blocked source topology on exact Veil8 (NEEDS_REWORK)

No implementation, no artifact, no PASS. The owner requested real bevels on an existing closed metal ruin fixture, conserving geometry/collision/route. Exact target SHA `640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a`. The actual source is an open-sided hex tube, not a closed solid. An independent source evaluator ran the exact original mesh generator with only the triangle collector and welded identical position keys. It found 12 triangles, 12 welded vertices, 24 unique edges, 12 boundary edges (the entire two unclosed rings), no zero-area triangles, and all 12 geometric face windings opposed to original assigned outward normals. No authored ruin collider appears in original `move(dt)`; only terrain surface physics is present. The existing closed crystal and orb are not metal and cannot be substituted. 

Do not conceal the topology with a screen-space normal effect, insert non-original primitive props or claim conservative collider preservation on a collider that does not exist. Safe future prerequisites are a separate source-authorized actual topology/contact/collision repair with a protected old renderer, then a distinct inset-bevel pass after actual closed/manifold geometry, winding, support and real collision checks. This note is not permission to silently repair or replace the owner's original geometry.

```sh
node topology.cjs /authorized/Veil8.html
```
No owner original or geometry files included. See [topology.json](topology.json) for observed source counts.