import * as T from 'three'

// One fixed key across the playable floor. Its projection stays anchored to
// the hall when the player turns the camera. The smaller fire lights stay local.
export const shadowUniforms={castMap:{value:null},toLight:{value:new T.Matrix4()}}
export const shadowCode=`
uniform mat4 toLight;
uniform sampler2D castMap;
float inShade(vec3 world,float bias){
 vec3 p=(toLight*vec4(world,1.)).xyz*.5+.5;
 if(max(abs(p.x-.5),abs(p.y-.5))>.497)return 0.;
 float shade=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 st=p.xy+vec2(float(i),float(j))*(1.47/1536.);
  shade+=smoothstep(bias,bias+.0008,p.z-texture2D(castMap,st).r);
 }
 return shade/9.;
}`
export function shadowPass(scene,characters){
 const camera=new T.OrthographicCamera(-14.5,14.5,14.5,-14.5,1,52)
 camera.position.set(-11,19,8);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 camera.layers.set(2)
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
 const map=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)})
 shadowUniforms.toLight.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 shadowUniforms.castMap.value=map.depthTexture
 return renderer=>{
  // New equipment joins the rig without rebuilding the shadow pass.
  for(const actor of characters)actor.root.traverseVisible(m=>{
   if(m.isMesh&&!m.material.transparent)m.layers.enable(2)
  })
  scene.overrideMaterial=depth
  renderer.setRenderTarget(map)
  renderer.render(scene,camera)
  scene.overrideMaterial=null
 }
}
