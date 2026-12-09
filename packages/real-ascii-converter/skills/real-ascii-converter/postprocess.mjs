// Optional color-only pass. Glyphs come from scene materials and particle shaders.
export const monochromeShader = {
  uniforms: { tDiffuse: { value: null }, strength: { value: 1 } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float strength;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      float y = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
      gl_FragColor = vec4(mix(color.rgb, vec3(y), clamp(strength, 0.0, 1.0)), color.a);
    }
  `,
};

export function attachMonochromePass(composer, ShaderPass) {
  const pass = new ShaderPass(monochromeShader);
  composer.addPass(pass);
  return {
    pass,
    setEnabled(value) { pass.enabled = !!value; },
    dispose() {
      composer.removePass(pass);
      pass.dispose();
    },
  };
}
