# Three-family prefix instancing — reusable visual-preserving optimization

Generic source-only utility for existing Living Architecture / Atlas optimization / Animation Quality workflows, derived from verified batching of three foliage shape families. Not a new vegetation generator or new skill. No owner model, received geometry, placement coordinates, asset IDs, source shader code, reference runtime, screenshots, audio or protected content included. The caller supplies all authorized inputs. Three.js r160 and r185.1 are external MIT dependencies; no Three runtime is bundled.

## Contract

Merge exactly three compatible indexed BufferGeometry families with bit-identical index and UV arrays, identical vertex topology/attribute schemas, explicit float32 positions/normals and nondegenerate triangles. Other attributes, groups, custom draw ranges, morphs, skinning, incompatible UV/topology, nonpositive instance determinant, nonfinite values and unsupported materials fail closed. Require one shared opaque, depth-writing PBR template with a common rendering pipeline; family differences may be geometry shape, normal and linear RGB base tint only. All material features are caller-owned. Do not collapse genuinely different alpha/textures/shading into one material or consider this proof of arbitrary opaque tie-order, transparency or full renderer parity.

Each source family retains its ordered prefix counts: q in {.08,.5,1}, count=0 for empty families, otherwise max(1,round(originalCount*q)). Combined data ordered by tier, family, source index; prefix q has exactly the original selected identities for every family. There is no automatic camera-distance threshold, new growth, animation, hidden density or FPS-triggered leaf removal. Source stem batches and other geometry remain separate and unchanged.

The utility performs no source geometry or shader modification. It clones the base material, preserves its prior onBeforeCompile chain and cache key, validates that the resulting actual Three standard shader source contains exactly one normal/position/color hook, and inserts per-instance family shape and normal selection BEFORE existing wind displacement, family base RGB BEFORE existing color_fragment so original per-instance colors continue to multiply. Missing or duplicated hooks, conflicting names or preflight errors abort allocation; no generic fallback. Source hook must be safe/idempotent on preflight and actual renderer compile. Supply the actual renderer if prior hook uses it; later source hook incompatibility also throws at compile. This is source-hook validation, not full PBR runtime compile proof.

Instance matrices and colors copied into standard actual Three buffers are expected float32-equivalent to separate original Three instanced meshes; no transform reinterpretation, identity renumbering or color conversion. Provide explicit linear RGB and affine positive-determinant matrices. Stable identity is an opaque caller field; public example uses only synthetic IDs.

## Usage

~~~js
const batch = META_THREE_FAMILY_PREFIX.create(THREE, {
  geometries: [familyGeometry0, familyGeometry1, familyGeometry2],
  families: [orderedEntries0, orderedEntries1, orderedEntries2],
  // each entry = { identity: stableValue, matrix: Matrix4, color: Color }
  baseMaterial: commonPBRMaterial,
  familyColors: [linearRGB0, linearRGB1, linearRGB2],
  // Caller must independently prove actual local shader deformation envelope.
  maxLocalDisplacement: [0, 0, provenMaxWindZ],
  renderer: renderer
});
scene.add(batch.mesh);
// Reuse exact preceding LOD policy; never silently reduce density:
batch.setLOD(q);  // .08, .5 or 1 only
batch.getSelection(q); // exact family/index/identity prefix
batch.summary.familyCounts[q];
batch.summary.trianglesPerInstance * batch.mesh.count;
batch.dispose(); // releases only cloned/owned mesh, geometry, material
~~~

Base material and all source geometries remain caller-owned, not disposed here. If every family is empty, skip batch allocation (constructor rejects empty batch). Caller must keep original source transforms, culling hierarchy, inspection interactions, wind timing and stem visibility. Do not attach unverified foliage onto original high-detail inspection geometry. Test actual old/ON/OFF/return in authorized project at identical scene state, camera, time and both orientations before adopting.

## Bounds and resource accounting

Exact static local vertex AABB computed across all three actual supplied shapes. Exact static selected-vertex AABB computed from actual float32 instance matrices and selected family geometry at all three prefixes. Explicit per-axis maximum local shader displacement expanded with absolute affine transform matrix. Per-prefix static and conservative expanded extents exposed; full expanded AABB and its conservative sphere remain stable across runtime count changes to avoid culling changes. Not a minimal bounding sphere or proof of undeclared nonlinear shader displacement. Update/rebuild after real source transform or geometry changes.

For N instances, matrix/color/family storage is N*(64+12+4) bytes, with four extra shape/normal attributes totaling 48*vertexCount bytes. One instancing draw replaces up to three family draws per render pass; if only one family is present, draw saving may be zero. Stems retain original draws. Triangle count and selected identities unchanged. Count-only LOD changes do not rewrite vertex/index/instance buffers; original wind uniform remains caller-controlled. Performance requires real device measurement rather than draw-call count alone.

## Evidence and replay

- Actual private building vegetation R2: four native comparisons (two landscape, two portrait), exact prior ON, original OFF and return RGBA, per-pass instances and whole-frame triangles unchanged; greenery draws including stems and both MAIN/reflection passes halved, leaf draws down two thirds. Frame calls 683→655, 336→320, 439→423, 253→241. Whole-frame triangles respectively 3,578,862 / 2,366,250 / 2,518,150 / 1,779,650 unchanged. No GL/JS/HTTP errors. Aggregate receipt only; private model/positions/IDs/hashes not bundled. This was actual pre-existing R2 implementation, not a native replay of generic library. Whole lush-world coverage and physical iPhone FPS remain HOLD.
- Generic CPU replay on actual Three r160 and r185: each 7 fixtures, 378 same identities/matrices/colors, 21 prefix bounds, 3,055 static vertex checks and 24,440 deformation-envelope corners, 42 explicit LOD transitions with unchanged attributes/full bounds, actual standard source hook chain and 24 negatives rejected.
- Actual Mesa llvmpipe GLES3 minimal instanced shader with Three r160/r185 chunks: three prefix render pairs (3 / 5 / 9 instances), baseline 3 draws versus merged 1, all 36,864 RGBA pixels exact in each pair and exact repeated merged render. This proves minimal shape/normal/color patch; not complete native PBR shader, real browser scene, whole game or physical iPhone performance.

~~~sh
# install three@0.160.0 or three@0.185.1 separately, or point META_THREE_MODULE to CJS build
node test-prefix-instancing.cjs
node export-gles-fixture.cjs
python test-gles-instancing.py
~~~

Second command creates synthetic generated fixture from actual Three shader chunks; generated fixture deliberately excluded from archive. Third command requires headless EGL/GLES3 with Mesa. All reusable new source and numerical receipts generic, no private source input required.
