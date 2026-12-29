// Exact selected Tideline MIT cloud helpers (upstream pin documented).
export default `  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  const float CLOUD_BASE = 700.0;
  const float CLOUD_TOP = 1750.0;
  // dedicated 3-octave coverage noise — the full FBM_OCT fbm is too
  // expensive inside a raymarch loop
  float cloudFbm(vec2 p) {
    float v = vnoise(p) * 0.52;
    p = p * 2.11 + vec2(13.7, 7.3);
    v += vnoise(p) * 0.28;
    p = p * 2.11 + vec2(13.7, 7.3);
    return v + vnoise(p) * 0.2;
  }
  // coarse mass only — used by the shadow probes
  float cloudMass(vec3 pos, vec2 windDrift, float covLo) {
    float y01 = clamp((pos.y - CLOUD_BASE) / (CLOUD_TOP - CLOUD_BASE), 0.0, 1.0);
    vec2 cuv = pos.xz * 0.00042 * uCloudScale + windDrift * 0.001;
    float mass = smoothstep(covLo, covLo + 0.42, cloudFbm(cuv));
    float prof = smoothstep(0.0, 0.08, y01) * smoothstep(1.0, 0.35 + mass * 0.45, y01);
    return mass * prof;
  }
`;
