// World-space animated haze; no textures, extra lights or screen-space overlay.
// Install must not read ctx.camera / ctx.tier: preview initializes them later.
const vertex = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const fragment = /* glsl */ `
uniform float uTime, uDensity, uHeight, uPhase, uWarm;
uniform vec3 uTint;
uniform vec3 uLampPos[8], uLampColor[8];
uniform float uLampStrength[8];
varying vec3 vWorld;
varying vec2 vUv;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.,0.)),f.x),
    mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
void main() {
  vec2 p = vec2(vWorld.x*0.18, vWorld.y*0.47);
  p += vec2(-uTime*0.055, uTime*0.012 + uPhase);
  float n = noise(p)*0.67 + noise(p*2.07+vec2(7.3,-3.1))*0.33;
  float band = smoothstep(0.23,0.79,n);
  float height = exp(-max(vWorld.y,0.0)/uHeight);
  float edge = smoothstep(0.,0.075,vUv.x)*smoothstep(0.,0.075,1.-vUv.x)
    *smoothstep(0.,0.06,vUv.y)*smoothstep(0.,0.16,1.-vUv.y);
  float alpha = uDensity*height*edge*(0.24+0.76*band);
  vec3 color = uTint;
  if (uWarm > 0.5) {
    vec3 scatter = vec3(0.);
    float weight = 0.;
    for (int i=0; i<8; ++i) {
      vec3 d = vWorld-uLampPos[i];
      float w = uLampStrength[i]*exp(-dot(d,d)/16.);
      scatter += uLampColor[i]*w;
      weight += w;
    }
    color = mix(color, scatter/max(weight,0.001), min(weight*0.52,0.76));
    alpha *= 1.0+min(weight*0.35,0.4);
  }
  gl_FragColor = vec4(color,clamp(alpha,0.,0.48));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export default {
  id: "fog-layers",
  order: 35,
  install(ctx) {
    const { THREE, scene, chunk } = ctx;
    const rail = chunk.cameraRail;
    const left = rail[0].position[0], right = rail.at(-1).position[0];
    const width = Math.max(80, Math.abs(right-left)+80);
    const center = (left+right)*0.5;
    const geometry = new THREE.PlaneGeometry(width, 24);
    const lamps = (chunk.lights || []).slice(0,8);
    const positions = Array.from({length:8},(_,i) =>
      new THREE.Vector3(...(lamps[i]?.position || [0,0,0])));
    const colors = Array.from({length:8},(_,i) =>
      new THREE.Color(lamps[i]?.color || "#000000"));
    const strengths = Array.from({length:8},(_,i) =>
      lamps[i] ? Math.min(1, Math.max(0, lamps[i].intensity/18)) : 0);
    // Z planes occupy the gaps between the existing Far, Mid and Play layers.
    const layers = [
      {z:-24, color:"#547b9e", density:0.40, height:12, phase:0, warm:0},
      {z:-7, color:"#52697d", density:0.29, height:6, phase:9, warm:0},
      {z:0.7, color:"#465c6d", density:0.19, height:2.8, phase:19, warm:1}
    ].map(cfg => {
      const material = new THREE.ShaderMaterial({
        vertexShader:vertex, fragmentShader:fragment,
        transparent:true, depthWrite:false, depthTest:true, fog:false,
        uniforms:{
          uTime:{value:0}, uDensity:{value:cfg.density},
          uHeight:{value:cfg.height}, uPhase:{value:cfg.phase},
          uTint:{value:new THREE.Color(cfg.color)}, uWarm:{value:cfg.warm},
          uLampPos:{value:positions}, uLampColor:{value:colors},
          uLampStrength:{value:strengths}
        }
      });
      const mesh = new THREE.Mesh(geometry,material);
      mesh.position.set(center,10,cfg.z);
      mesh.name = "living-haze-"+cfg.z;
      scene.add(mesh);
      return {mesh,material,cfg};
    });
    let time = 0;
    return {
      update(dt) {
        time += Math.min(Math.max(dt,0),0.05);
        const tier = ctx.tier;
        layers.forEach(({mesh,material,cfg},i) => {
          mesh.visible = tier > 0 || i === 0;
          if (tier === 1 && i === 1) mesh.visible = false;
          material.uniforms.uTime.value = time;
          material.uniforms.uDensity.value = cfg.density*(tier === 0 ? 0.72 : 1);
        });
      },
      dispose() {
        for (const {mesh,material} of layers) {
          scene.remove(mesh);
          material.dispose();
        }
        geometry.dispose();
      }
    };
  }
};
