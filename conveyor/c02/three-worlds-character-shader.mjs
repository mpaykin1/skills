// Opt-in pinned-source experiment, never a universal support rule.
const vertex = 'vC=aCol; vE=aEm; vA=aAo; gl_Position=projectionMatrix*viewMatrix*wp;';
const fragment = 'gl_FragColor=vec4(applyFog(lit,em,vW),1.);';
export function isThreeWorldsCharacter(material, object) {
  return Boolean(object?.isMesh && material?.isShaderMaterial
    && material.vertexShader.split(vertex).length === 2
    && material.fragmentShader.split(fragment).length === 2);
}
export function resolveThreeWorldsCharacter(material, object) {
  if (!isThreeWorldsCharacter(material, object)) return null;
  return {vertexAnchor: 'gl_Position=projectionMatrix*viewMatrix*wp;', fragmentAnchor: fragment};
}
