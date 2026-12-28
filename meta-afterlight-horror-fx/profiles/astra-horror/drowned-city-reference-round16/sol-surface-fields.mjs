// Metric soil field deposited only where the source mesh was sampled in a moist recess.
export function buildSolSoilField(T, samples, waterLevel) {
  const min = new T.Vector3(-6.5, waterLevel - .06, -29);
  const span = new T.Vector3(14.3, 1.45, 37);
  const width = 160;
  const height = 64;
  const depth = 400;
  const cell = span.clone().divide(new T.Vector3(width,height,depth));
  const values = new Uint8Array(width * height * depth);
  let deposits = 0;

  for (const {point,recess,moisture,shade,age} of samples) {
    if (recess < .28 || moisture < .23 || age < .20) continue;
    const strength = recess * moisture * shade;
    deposits++;
    const dx = (point[0] - min.x)/cell.x - .5;
    const dy = (point[1] - min.y)/cell.y - .5;
    const dz = (point[2] - min.z)/cell.z - .5;
    for (let z = Math.max(0,Math.floor(dz - 1.5)); z <= Math.min(depth - 1,Math.ceil(dz + 1.5)); z++) {
      for (let y = Math.max(0,Math.floor(dy - 2.5)); y <= Math.min(height - 1,Math.ceil(dy + 2.5)); y++) {
        for (let x = Math.max(0,Math.floor(dx - 1.5)); x <= Math.min(width - 1,Math.ceil(dx + 1.5)); x++) {
          const d2 = (x-dx)**2 + ((y-dy)*.60)**2 + (z-dz)**2;
          const index = (z * height + y) * width + x;
          values[index] = Math.max(values[index],Math.round(255 * strength * Math.exp(-1.45*d2)));
        }
      }
    }
  }
  const texture = new T.Data3DTexture(values,width,height,depth);
  texture.format = T.RedFormat;
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return {texture,min,span,deposits};
}
