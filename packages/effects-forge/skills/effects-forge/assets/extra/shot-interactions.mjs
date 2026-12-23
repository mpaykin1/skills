// Three.js visual-only effects for new-shots-04/11/13.
// Use dedicated recoil pivot; wing mesh must have local UVs and built-in material.
export function createShotInteractions(T,scene,{maxHeat=8,maxWings=32}={}){
 const root=new T.Group();root.name='CAR EFFECTS / heat';scene.add(root);
 const geometry=new T.PlaneGeometry(2,2),target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
 const size=new T.Vector2(),q=new T.Quaternion(),heat=[],recoils=new Map(),wings=new Map();
 let disposed=false;
 const vert=`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const frag=`uniform sampler2D backgroundMap;uniform vec2 resolution;uniform float age;uniform float strength;varying vec2 vUV;
 void main(){vec2 p=vUV*2.-1.;float r=length(p);float mask=(1.-smoothstep(.35,1.,r))*(1.-age);if(mask<.003)discard;
 vec2 wobble=vec2(sin(p.y*17.+age*24.)+sin(p.x*7.-age*13.),cos(p.x*15.-age*21.));
 vec2 uv=clamp(gl_FragCoord.xy/resolution+wobble*strength*mask/resolution,vec2(.001),vec2(.999));
 gl_FragColor=vec4(texture2D(backgroundMap,uv).rgb,mask);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
 function removeHeat(i){const h=heat[i];root.remove(h.mesh);h.mesh.material.dispose();heat.splice(i,1);}
 const HOLES=12;
 // Inject independent UV varying even if material has no texture map.
 function patch(mat,holes){
  const previous=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile=(shader,renderer)=>{
   previous(shader,renderer);shader.uniforms.ceWingHoles={value:holes};
   shader.vertexShader='varying vec2 ceWingUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nceWingUV=uv;');
   shader.fragmentShader='varying vec2 ceWingUV;uniform vec3 ceWingHoles[12];\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   for(int i=0;i<12;i++){vec3 h=ceWingHoles[i];if(h.z>0.){vec2 d=ceWingUV-h.xy;float a=atan(d.y,d.x);float edge=h.z*(1.+.17*sin(a*7.+float(i)*1.7)+.11*cos(a*13.));if(length(d)<edge)discard;}}`);
  };
  mat.customProgramCacheKey=()=>key()+'|CE-wing-uv-12-v1';mat.needsUpdate=true;return mat;
 }
 function resetWing(mesh){const w=wings.get(mesh);if(!w)return false;mesh.material=w.original;mesh.customDepthMaterial=w.oldDepth;mesh.customDistanceMaterial=w.oldDistance;w.material.dispose();w.depth.dispose();w.distance.dispose();wings.delete(mesh);return true;}
 function clearRecoil(pivot){const r=recoils.get(pivot);if(!r)return false;pivot.position.copy(r.base);recoils.delete(pivot);return true;}
 return {
 heatDistortion(position,{radius=.8,life=.55,strength=14}={}){
  if(disposed||heat.length>=maxHeat||!(life>0&&radius>0))return false;
  const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,depthTest:true,uniforms:{backgroundMap:{value:target.texture},resolution:{value:size},age:{value:0},strength:{value:Math.max(0,Math.min(50,strength))}}});
  const mesh=new T.Mesh(geometry,material);mesh.position.copy(position);mesh.scale.setScalar(radius);mesh.renderOrder=1000;root.add(mesh);heat.push({mesh,t:0,life,radius});return true;
 },
 // Local space: pass axis in pivot parent's coordinates, facing forward.
 recoil(pivot,axis,{distance=.17,duration=.24}={}){
  if(disposed||!pivot?.position||axis.lengthSq()<1e-10||!(duration>0&&distance>=0))return false;
  const previous=recoils.get(pivot);
  const base=previous?previous.base:pivot.position.clone();
  const direction=axis.clone().normalize().negate();
  recoils.set(pivot,{base,direction,t:0,duration,distance:Math.min(.5,distance)});pivot.position.copy(base);return true;
 },
 wingHole(mesh,u,v,r=.08){
  if(disposed||!mesh?.isMesh||!mesh.geometry?.attributes?.uv||Array.isArray(mesh.material)||!Number.isFinite(u)||!Number.isFinite(v)||!Number.isFinite(r)||u<0||u>1||v<0||v>1||r<=0)return false;
  let w=wings.get(mesh);
  if(!w){
   if(wings.size>=maxWings)return false;
   const m=mesh.material;if(!(m.isMeshStandardMaterial||m.isMeshBasicMaterial||m.isMeshPhongMaterial||m.isMeshLambertMaterial))return false;
   const holes=Array.from({length:HOLES},()=>new T.Vector3(0,0,-1));
   const material=patch(m.clone(),holes),depth=patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:m.side,map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest}),holes),distance=patch(new T.MeshDistanceMaterial({side:m.side,map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest}),holes);
   w={original:m,oldDepth:mesh.customDepthMaterial,oldDistance:mesh.customDistanceMaterial,material,depth,distance,holes,next:0};
   mesh.material=material;mesh.customDepthMaterial=depth;mesh.customDistanceMaterial=distance;wings.set(mesh,w);
  }
  if(w.next>=HOLES)return false;
  w.holes[w.next++].set(u,v,Math.min(.45,r));return true;
 },
 resetWing,clearRecoil,
 update(dt,camera){
  if(disposed||!Number.isFinite(dt)||dt<=0)return;
  camera?.getWorldQuaternion(q);
  for(let i=heat.length-1;i>=0;i--){const h=heat[i];h.t+=dt;if(h.t>=h.life){removeHeat(i);continue;}const f=h.t/h.life;h.mesh.scale.setScalar(h.radius*(1+.6*f));h.mesh.position.y+=dt*.45;if(camera)h.mesh.quaternion.copy(q);h.mesh.material.uniforms.age.value=f;}
  for(const [pivot,r] of recoils){r.t+=dt;if(r.t>=r.duration){clearRecoil(pivot);continue;}const f=r.t/r.duration;const shape=Math.sin(Math.PI*f)*Math.exp(-3*f)*2.15;pivot.position.copy(r.base).addScaledVector(r.direction,r.distance*shape);}
 },
 // Full-canvas WebGLRenderer. With postprocessing instead provide a custom equivalent scene-color capture.
 render(renderer,camera){
  if(disposed)return;
  if(!heat.length){renderer.render(scene,camera);return;}
  const oldTarget=renderer.getRenderTarget();
  if(oldTarget!==null)throw new Error('heat render expects the default framebuffer');
  renderer.getDrawingBufferSize(size);if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y);
  const visibility=root.visible;root.visible=false;
  try{renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);}
  finally{root.visible=visibility;renderer.setRenderTarget(oldTarget);}
  renderer.render(scene,camera);
 },
 get activeHeat(){return heat.length;},get activeRecoils(){return recoils.size;},get damagedWings(){return wings.size;},
 dispose(){if(disposed)return;for(const p of [...recoils.keys()])clearRecoil(p);for(const m of [...wings.keys()])resetWing(m);while(heat.length)removeHeat(heat.length-1);geometry.dispose();target.dispose();scene.remove(root);disposed=true;}
 };
}
