export function isStaticMesh(mesh) {
  return mesh.isMesh && !mesh.isSkinnedMesh && !mesh.isInstancedMesh &&
    mesh.geometry?.attributes?.position && !Object.keys(mesh.geometry.morphAttributes ?? {}).length;
}

// Supply the BVH library paired with the game's Three.js runtime.
export function createSpatialIndex(BVH, root) {
  const trees = new Map();
  root.traverse(object => {
    if (!isStaticMesh(object) || trees.has(object.geometry)) return;
    trees.set(object.geometry, new BVH.MeshBVH(object.geometry, { indirect: true }));
  });
  return { get: geometry => trees.get(geometry), dispose: () => trees.clear() };
}

export async function optimizeCopy({ io, MeshoptEncoder, MeshoptDecoder, meshopt, source }) {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const document = await io.readBinary(source.slice());
  // This opt-in path quantizes data. Keep the original and check fidelity before adopting the result.
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  return io.writeBinary(document);
}
