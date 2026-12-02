import { PlaneGeometry } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

export function makePuddles() {
  const original = Reflector.ReflectorShader;
  const shader = {
    uniforms: original.uniforms,
    vertexShader: original.vertexShader
      .replace("varying vec4 vUv;", "varying vec4 vUv; varying vec2 surface;")
      .replace("vUv = textureMatrix", "surface = position.xy; vUv = textureMatrix"),
    fragmentShader: original.fragmentShader
      .replace("varying vec4 vUv;", "varying vec4 vUv; varying vec2 surface;")
      .replace("gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );", `
        float puddlePattern = sin(surface.x * 1.1 + sin(surface.y * 2.3))
                      + sin(surface.y * 2.4 - surface.x * .11);
        float mask = smoothstep(.1, 1.1, puddlePattern) * (1. - smoothstep(6., 8., abs(surface.y)));
        gl_FragColor = vec4(base.rgb * color, .45 * mask);
      `)
  };
  const reflection = new Reflector(new PlaneGeometry(150, 16), {
    color: 0xc3d9ed, textureWidth: 512, textureHeight: 256, multisample: 0, shader
  });
  reflection.rotation.x = -Math.PI / 2;
  reflection.position.set(0, 0.015, -2);
  reflection.material.transparent = true;
  reflection.material.depthWrite = false;
  return reflection;
}
