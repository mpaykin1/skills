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
    const originals = [object.material].flat().filter(Boolean);
    rows.push({
      id: object.uuid,
      name: object.name,
      type: object.type,
      vertices: object.geometry?.attributes?.position?.count ?? 0,
      skinned: !!object.isSkinnedMesh,
      instanced: !!object.isInstancedMesh,
      morphs: !!object.morphTargetInfluences,
      clips: (object.animations ?? []).map(({ name, duration }) => ({ name, duration })),
      materials: originals.map(material => ({
        name: material.name,
        type: material.type,
        transparent: material.transparent,
        custom: !!material.isShaderMaterial,
        semantic: object.userData?.asciiMaterial ?? material.userData?.asciiMaterial ?? null,
      })),
      protected: !!object.userData?.asciiSkip,
    });
  });
  return rows;
}

export function surfacePhase(kind, time) {
  return (materials[kind]?.flow ?? [0, 0]).map(velocity => velocity * time);
}

export function glyphLOD(projectedCellPixels) {
  return Math.max(0, Math.min(1, (projectedCellPixels - 1.5) / 3));
}

// Kept for external v0.6 material adapters.
export const flowGLSL = `
  vec2 asciiFlow(vec2 surfaceUV, vec2 velocity, float elapsed) {
    return surfaceUV + velocity * elapsed;
  }
  float asciiVisibility(vec2 uv) {
    float footprint = max(length(dFdx(uv)), length(dFdy(uv)));
    return 1.0 - smoothstep(0.25, 0.75, footprint);
  }
`;
