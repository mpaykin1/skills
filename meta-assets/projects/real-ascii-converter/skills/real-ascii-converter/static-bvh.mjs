import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';

// Opt in on a static mesh with exclusively owned geometry. Indirect mode retains index order.
export function attachStaticRaycast(mesh) {
  const { geometry } = mesh;
  if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.isInstancedMesh ||
      Object.keys(geometry.morphAttributes).length || geometry.boundsTree) {
    throw new Error('Expected a static mesh with dedicated geometry and no existing BVH');
  }
  const original = mesh.raycast;
  const tree = new MeshBVH(geometry, { indirect: true });
  geometry.boundsTree = tree;
  mesh.raycast = acceleratedRaycast;
  return () => {
    if (mesh.raycast === acceleratedRaycast) mesh.raycast = original;
    if (geometry.boundsTree === tree) delete geometry.boundsTree;
  };
}
