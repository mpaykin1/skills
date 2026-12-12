export const materials = {
  stone: { glyphs: ' .:#/%', density: 15 },
  wood: { glyphs: ' -=|/', density: 12 },
  metal: { glyphs: ' .:+#', density: 18 },
  skin: { glyphs: ' .:o', density: 22 },
  fabric: { glyphs: ' .:/', density: 20 },
  foliage: { glyphs: ' .,v^', density: 14 },
  water: { glyphs: ' .:-~', density: 16, flow: [0.12, -0.5] },
  fire: { glyphs: ' .:^*', density: 12, flow: [0, -1.8] },
  smoke: { glyphs: ' .:~', density: 8, flow: [0.1, -0.35] },
  glass: { glyphs: ' .:+', density: 18 },
};

export function inventory(root) {
  const rows = [];
  root.traverse(object => {
    if (!object.isMesh && !object.isPoints && !object.isSprite && !object.isLight) return;
    const assigned = Array.isArray(object.material) ? object.material : [object.material];
    rows.push({
      id: object.uuid,
      name: object.name,
      type: object.type,
      vertices: object.geometry?.attributes?.position?.count ?? 0,
      skinned: Boolean(object.isSkinnedMesh),
      instanced: Boolean(object.isInstancedMesh),
      morphs: Boolean(object.morphTargetInfluences),
      clips: (object.animations ?? []).map(({name, duration}) => ({name, duration})),
      materials: assigned.filter(Boolean).map(material => ({
        name: material.name,
        type: material.type,
        transparent: material.transparent,
        custom: Boolean(material.isShaderMaterial),
        semantic: object.userData?.asciiMaterial ?? material.userData?.asciiMaterial ?? null,
      })),
      protected: Boolean(object.userData?.asciiSkip),
    });
  });
  return rows;
}
