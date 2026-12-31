// Stable per-material uniform identity across first compile and lazy shader variants.
// Host remains responsible for applying the authoritative inspection state before each render.
export function createInspectUniform(material){
 if(!material?.userData||typeof material.userData!=='object')throw Error('material must expose userData');
 if(material.userData.inspectUniform)throw Error('material inspection binding already present');
 const uniform={value:0};material.userData.inspectUniform=uniform;
 return Object.freeze({set(active){uniform.value=active?1:0},bind(shader){if(!shader?.uniforms)throw Error('shader uniforms missing');shader.uniforms.uInspect=uniform;return shader},uniform});
}
