// Observer V7 uses bespoke GLSL for world surfaces, billboards and particles.
// Only opt in for the reviewed source revision. Unknown anchors fail closed.
export const observerV7Source = 'https://raw.githubusercontent.com/mpaykin1/meta6/c9fcd646e7bd35fc02dba4d234345610aa2db87d/observer-world-en-v7/index.html';

const modelView = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);';
const billboard = 'gl_Position = projectionMatrix * mvPosition;';
const alphaColor = 'gl_FragColor = vec4(uColor, a);';
const flat = 'vec3(0.0, 0.0, 1.0)';
const ground = 'vec3(0.0, 1.0, 0.0)';

const meshRules = [
  [billboard, 'gl_FragColor = vec4(col, alpha);', {position: 'vWorld', normal: ground}],
  [modelView, 'gl_FragColor = vec4(col, 1.0);', {sky: true}],
  ['gl_Position = projectionMatrix * mv;', alphaColor, {position: 'wp.xyz', normal: 'normal'}],
  [billboard, 'gl_FragColor = vec4(c.rgb * (1.0 + uGlow * l * l * 3.0), 1.0);', {normal: flat}],
  [billboard, alphaColor, {normal: flat}],
  [billboard, 'gl_FragColor = vec4(col, vAlpha);', {normal: flat}],
  [billboard, 'gl_FragColor = vec4(c, a);', {normal: flat}],
  ['gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);',
    'gl_FragColor = vec4(col * (2.0 + 3.0 * uLevel), 1.0);', {normal: flat}],
  [modelView, 'gl_FragColor = vec4(vec3(1.0, 0.75, 0.3) * 2.2, a);', {normal: ground}],
  [modelView, 'gl_FragColor = vec4(0.06, 0.03, 0.1, a);', {normal: ground}],
  [billboard, 'gl_FragColor = vec4(t.rgb * vCol.rgb + t.rgb * vCol.a * (0.4 + l * l * 3.0), 1.0);',
    {normal: flat}],
  [modelView, 'gl_FragColor = vec4(vColor.rgb * (1.0 + (1.0 - s) * 1.2), a);', {normal: flat}],
];

export function resolveObserverV7Shader(material, object) {
  const {vertexShader, fragmentShader} = material;
  if (object.isPoints) {
    const fragmentAnchor = 'gl_FragColor = vec4(vColor, a);';
    if (vertexShader.includes('gl_PointSize =') && fragmentShader.includes(fragmentAnchor)) {
      return {point: true, fragmentAnchor};
    }
    return null;
  }
  if (!object.isMesh) return null;
  const match = meshRules.find(([vertex, fragment]) =>
    vertexShader.includes(vertex) && fragmentShader.includes(fragment));
  if (!match) return null;
  const [vertexAnchor, fragmentAnchor, options] = match;
  return {vertexAnchor, fragmentAnchor, ...options};
}
