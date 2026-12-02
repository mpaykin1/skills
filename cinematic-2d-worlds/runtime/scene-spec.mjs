// Convert a self-contained LDtk 1.5 export to the shared X-travel/Y-up/Z-depth contract.
// Fields are identified by LDtk identifiers so authoring order does not affect output.
export function importLdtk(project) {
  if (!/^1\.5\./.test(project.jsonVersion) || !project.levels?.length) {
    throw new Error("Expected a single-world LDtk 1.5 export with embedded levels");
  }
  const ppm = Number(project.pixelsPerMeter ?? 16);
  if (!Number.isFinite(ppm) || ppm <= 0) throw new Error("Invalid pixelsPerMeter");
  function point(x, y, z) {
    return [x / ppm, -y / ppm, z];
  }
  const chunks = project.levels.map(level => {
    if (!level.layerInstances) throw new Error(`Embed LDtk level ${level.identifier} before building`);
    const chunk = {
      id: level.identifier,
      bounds: [
        point(level.worldX, level.worldY + level.pxHei, -60),
        point(level.worldX + level.pxWid, level.worldY, 10)
      ],
      assets: [], colliders: [], portals: [], lights: [], ambientEvents: [], cameraRail: []
    };
    for (const layer of [...level.layerInstances].reverse()) {
      if (layer.__type !== "Entities") continue;
      for (const entity of layer.entityInstances) {
        const fields = Object.fromEntries(entity.fieldInstances.map(f => [f.__identifier, f.__value]));
        const z = fields.Depth ?? 0;
        const left = level.worldX + layer.__pxTotalOffsetX + entity.px[0] - entity.__pivot[0] * entity.width;
        const bottom = level.worldY + layer.__pxTotalOffsetY + entity.px[1] + (1 - entity.__pivot[1]) * entity.height;
        const position = point(left, bottom, z);
        const id = entity.iid;
        switch (entity.__identifier) {
          case "Building":
            chunk.assets.push({ id, kind: "preview-facade", layer: layer.__identifier,
              position, size: [entity.width / ppm, entity.height / ppm, fields.Thickness],
              material: fields.Material, sign: fields.Sign ?? null });
            break;
          case "Collider":
            chunk.colliders.push({ id, position, size: [entity.width / ppm, entity.height / ppm, fields.Thickness] });
            break;
          case "Portal":
            chunk.portals.push({ id, position, destination: fields.Destination });
            break;
          case "Light":
            chunk.lights.push({ id, position, color: fields.Color, intensity: fields.Intensity });
            break;
          case "Ambient":
            chunk.ambientEvents.push({ id, position, event: fields.Event });
            break;
          case "Camera":
            chunk.cameraRail.push({ id, position });
            break;
          default:
            throw new Error(`Unsupported entity ${entity.__identifier} (${id})`);
        }
      }
    }
    chunk.cameraRail.sort((a, b) => a.position[0] - b.position[0]);
    return chunk;
  });
  const ids = new Set(chunks.map(chunk => chunk.id));
  if (ids.size !== chunks.length) throw new Error("Duplicate level identifier");
  for (const chunk of chunks) {
    for (const portal of chunk.portals) {
      if (!ids.has(portal.destination)) throw new Error(`Unknown portal destination ${portal.destination}`);
    }
  }
  return { version: 1, units: "meters", axes: { travel: "X", up: "Y", depth: "Z" }, chunks };
}
