# Instance-local baked visibility for shared geometry
A Three.js mesh can intentionally share an immutable geometry with transformed
instances. A distinct **per-instance** baked visibility attribute cannot safely
be written to that geometry several times: the last write wins for all owners.
Audit the actual runtime arrays against their assigned source masks, not just
the serialized bake.

This helper creates a separate BufferGeometry shell per repeated owner while
keeping existing index, base BufferAttributes, morph data and draw ranges.
Only the caller's new per-instance attribute is separate. It performs no bake,
does not clone vertex buffers, and is not full GI. Use for static immutable
attributes and a coordinated scene lifetime only. Three.js buffer attribute
cache ownership is shared: never dispose one shell independently of other
owners during use; add explicit resource retirement/refcount if needed.
Measure actual GPU allocations separately; object pointer identity alone is
not a GPU memory measurement. Retain exact legacy fallback, actual OFF/return,
matched view/pose, protected source materials and no external claims.

Run `THREE_MODULE=/path/to/three.cjs node test.cjs` on actual Three.js.
No owner meshes, mask values, coordinates or media are in this source module.
