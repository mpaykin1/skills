import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { isStaticMesh } from './pipeline.mjs';

const leases = new WeakMap();

// Opt in on a static mesh with exclusively owned geometry. Indirect mode retains index order.
export function attachStaticRaycast(mesh) {
  const { geometry } = mesh;
  if (!isStaticMesh(mesh) || geometry.boundsTree || leases.has(mesh)) {
    throw new Error('Expected a static mesh with dedicated geometry and no active BVH lease');
  }
  const original = mesh.raycast;
  const tree = new MeshBVH(geometry, { indirect: true });
  const lease = { tree, original };
  geometry.boundsTree = tree;
  mesh.raycast = acceleratedRaycast;
  leases.set(mesh, lease);
  return () => {
    // An old or repeated release must never tear down a newer attachment.
    if (leases.get(mesh) !== lease) return;
    leases.delete(mesh);
    if (mesh.raycast === acceleratedRaycast) mesh.raycast = original;
    if (geometry.boundsTree === tree) delete geometry.boundsTree;
  };
}
