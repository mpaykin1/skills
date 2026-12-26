// M14s source-baked, bounded direct window light on existing terrain, road and roadside drift receivers.
// No new world geometry, no light count change, no dynamic shadow-map cost. Single procedural RGBA data texture.
function m14sAttachReceiver(T,material,texture,field,uniform,audit){
 if(!material?.isMeshStandardMaterial)throw Error('M14s expected actual PBR receiver');
 let prior=material.onBeforeCompile,key=material.customProgramCacheKey.call(material);
 const replace=(s,k,v)=>{if(s.split(k).length!==2)throw Error('M14s unique shader marker missing '+k);return s.replace(k,v)};
 material.onBeforeCompile=function(shader,renderer){
  prior.call(material,shader,renderer);shader.uniforms.uM14sField={value:texture};shader.uniforms.uM14sEnabled=uniform;shader.uniforms.uM14sBounds={value:new T.Vector4(field.bounds[0],field.bounds[2],field.bounds[1]-field.bounds[0],field.bounds[3]-field.bounds[2])};
  shader.vertexShader=replace(shader.vertexShader,'#include <common>','#include <common>\nvarying vec3 vM14sWorld;');
  shader.vertexShader=replace(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14sWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=replace(shader.fragmentShader,'#include <common>','#include <common>\nvarying vec3 vM14sWorld; uniform sampler2D uM14sField; uniform float uM14sEnabled; uniform vec4 uM14sBounds;');
  shader.fragmentShader=replace(shader.fragmentShader,'#include <opaque_fragment>',`
  // Irradiance is source-ray baked in metric world coordinates, RGB is linear diffuse coefficient.
  vec2 m14sUV=(vM14sWorld.xz-uM14sBounds.xy)/uM14sBounds.zw;
  if(uM14sEnabled>0.5&&all(greaterThanEqual(m14sUV,vec2(0.0)))&&all(lessThanEqual(m14sUV,vec2(1.0)))){
   vec4 m14sSample=texture2D(uM14sField,m14sUV);
   float m14sY=m14sSample.a*4.0-2.0;
   float m14sSupport=1.0-smoothstep(0.10,0.32,abs(vM14sWorld.y-m14sY));
   outgoingLight+=diffuseColor.rgb*m14sSample.rgb*m14sSupport;
  }
  #include <opaque_fragment>`);
  audit.compiled++;
 };
 material.customProgramCacheKey=()=>key+'|m14s-native-aperture-irradiance-v1';material.needsUpdate=true;
}
function m14sApplyReceiverField(T,scene,world,field){
 let str=atob(field.packed),packed=Uint8Array.from(str,c=>c.charCodeAt(0)),rgba=m14sUnpackRGBA(packed,field.W*field.H);
 let texture=new T.DataTexture(rgba,field.W,field.H,T.RGBAFormat,T.UnsignedByteType);texture.colorSpace=T.NoColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.flipY=false;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.unpackAlignment=1;texture.needsUpdate=true;
 const receiver=[],mats=new Set(),owners=new Map();scene.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))owners.set(o.material,(owners.get(o.material)||0)+1)});
 world.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let kind=o.geometry?.attributes?.m14bMask?'terrain':o.userData.m14jRoad?'road':o.userData.m14hSnowbank?'bank':null;if(kind){receiver.push({o,kind});mats.add(o.material)}});
 if(receiver.length!==3||mats.size!==3||receiver.some(x=>owners.get(x.o.material)!==1))throw Error('M14s receiver ownership or inventory changed');
 let uniform={value:1},audit={fieldWidth:field.W,fieldHeight:field.H,bounds:field.bounds,rawBytes:rgba.byteLength,packedBytes:packed.byteLength,litPixels:field.litPixels,sources:field.sources,receiverKinds:receiver.map(x=>x.kind),newTextures:1,newDraws:0,newTriangles:0,newDynamicLights:0,compiled:0,sourceDigest:field.sha256,enabled:true};
 for(let {o} of receiver)m14sAttachReceiver(T,o.material,texture,field,uniform,audit);
 // Existing native QA access only: no user controls, no extra RAF. Toggle actual shader uniform without geometry or phase edits.
 window.__winterApertureLightAudit=audit;window.__winterApertureLightField={texture,rgba,field};
 window.__winterApertureLightSet=v=>{if(typeof v!=='boolean')throw Error('M14s QA toggle requires boolean');uniform.value=v?1:0;audit.enabled=v;};
 return audit;
}
