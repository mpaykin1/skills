// Strictly scoped RF roof surface light transfer. Source geometry/map bytes are not modified.
// No added light, emissive, global tint, water shader, or reference-image data.
const MAT_NAMES=['RF rolled black wrought flange','RF oxidised iron web and clips','RF burnished fixing and puddle weld'];
const ATTR='canopyTransfer';
function sourceBind(o){
 let h=2166136261,j=0x9e3779b9,n=0;const bytes=a=>{for(const v of a){h=Math.imul(h^v,16777619);j=Math.imul(j^v,2246822519);n++}};
 for(const a of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.attributes.uv,o.geometry.attributes.color,o.geometry.index])if(a)bytes(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));
 bytes(new Uint8Array(new Float64Array(o.matrixWorld.elements).buffer));return[n,h>>>0,j>>>0];
}
const checksum=a=>{let h=2166136261;for(const v of a)h=Math.imul(h^v,16777619);return h>>>0};
function directChunk(T){
 const text=T.ShaderChunk.lights_fragment_begin,start=text.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),end=text.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )',start),marker='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
 if(start<0||end<0)throw Error('canopy local directional shader anchors missing');
 const block=text.slice(start,end);
 if(block.split(marker).length!==2)throw Error('canopy local directional shader call changed');
 // PhysicalMaterial copy used for the actual two known directional sources ONLY.
 // World directions are transformed by the real current camera (including planar reflected view),
 // not by pre-authored screen coordinates or an assumed renderer light-array index.
 const replacement=`{
 if (canopySceneView>.5&&(canopyL05>.5||canopyL06>.5)) {
  vec3 canCoolView=normalize((viewMatrix*vec4(canopyCoolDir,0.0)).xyz);
  vec3 canSunView=normalize((viewMatrix*vec4(canopySunDir,0.0)).xyz);
  bool canCool=dot(directLight.direction,canCoolView)>.99999;
  bool canSun=dot(directLight.direction,canSunView)>.99999;
  if(canCool||canSun) {
   IncidentLight canLight=directLight;
   PhysicalMaterial canMat=material;
   float canVisible=clamp(canCool?vCanopyTransfer.y:vCanopyTransfer.z,0.0,1.0);
   // The original cool fill had no shadow map. Only its exact RF receivers receive
   // the actual opaque triangle visibility transfer; existing sun GPU shadow is retained.
   if(canCool&&canopyL05>.5)canLight.color*=canVisible;
   #if defined(USE_ROUGHNESSMAP) && defined(USE_MAP)
   if(canopyL06>.5){
    float canMetal=clamp(texelRoughness.b,0.0,1.0);
    // Source ORM B is conductor fraction. Existing source color map already contains
    // authored exposed metal / oxide colors. Use source conductor reflectance for
    // F0; keep the existing tinted dielectric diffuse fraction. No added energy,
    // no additive emission, no arbitrary color multiplier, no new texture sample.
    canMat.diffuseColor=mix(material.diffuseColor,diffuseColor.rgb*(1.0-canMetal),canVisible);
    canMat.specularColor=mix(material.specularColor,mix(vec3(.04),sampledDiffuseColor.rgb,canMetal),canVisible);
   }
   #endif
   RE_Direct(canLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,canMat,reflectedLight);
  }else{ ${marker} }
 }else{ ${marker} }
}`;
 return text.slice(0,start)+block.replace(marker,replacement)+text.slice(end);
}
export function installCanopyLocalLight(T,parts,{cool,sun,cache,enabled=false}){
 const disabled=reason=>({ok:false,set(){return false},inspection(){},probe:()=>({ok:false,reason,scope:'preserved exact baseline; no partial light transfer'})});
 const receivers=parts.filter(o=>!o.material?.transparent&&MAT_NAMES.includes(o.material?.name));
 if(cache?.schema!==1||cache.parts!==receivers.length||cache.table?.length!==receivers.length||JSON.stringify(cache.materials)!==JSON.stringify(MAT_NAMES)||!cool?.isDirectionalLight||!sun?.isDirectionalLight||cool.castShadow||!sun.castShadow)return disabled('source shape or directional light contract');
 const dir=q=>q.getWorldPosition(new T.Vector3()).sub(q.target.getWorldPosition(new T.Vector3())).normalize();
 const coolDir=dir(cool),sunDir=dir(sun),dirs=[coolDir,sunDir];
 if(!Array.isArray(cache.directions)||cache.directions.length!==2||dirs.some((d,i)=>d.distanceTo(new T.Vector3().fromArray(cache.directions[i]??[]))>1e-10))return disabled('actual directional source changed');
 let bytes;try{bytes=Uint8Array.from(atob(cache.data),c=>c.charCodeAt(0))}catch{return disabled('invalid transfer data')}
 if(bytes.length!==cache.vertices*3||checksum(bytes)!==cache.checksum)return disabled('transfer byte length/checksum');
 let off=0;const staged=[],materials=new Set();
 for(let i=0;i<receivers.length;i++){const o=receivers[i],a=cache.table[i],n=o.geometry.attributes.position.count,b=sourceBind(o),m=o.material;
  if(!Array.isArray(a)||a.length!==5||a[0]!==n||a[1]!==b[0]||a[2]!==b[1]||a[3]!==b[2]||a[4]!==MAT_NAMES.indexOf(m.name)||!m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||!m.map||!m.roughnessMap||m.metalnessMap||o.geometry.attributes[ATTR]||off+n*3>bytes.length)return disabled('exact RF source binding changed at part '+i);
  staged.push({o,arr:bytes.slice(off,off+n*3)});off+=n*3;materials.add(m);
 }
 if(off!==bytes.length||materials.size!==3)return disabled('incomplete RF source transfer');
 const chunk=directChunk(T),u={l05:{value:enabled?1:0},l06:{value:enabled?1:0},view:{value:1},coolDir:{value:coolDir},sunDir:{value:sunDir}};
 for(const {o,arr} of staged)o.geometry.setAttribute(ATTR,new T.Uint8BufferAttribute(arr,3,true));
 for(const m of materials){const old=m.onBeforeCompile,oldKey=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,renderer){old.call(this,sh,renderer);
   if(!sh.vertexShader.includes('#include <begin_vertex>')||!sh.fragmentShader.includes('#include <lights_fragment_begin>')||!sh.fragmentShader.includes('#include <aomap_fragment>'))throw Error('RF local light shader anchors changed');
   Object.assign(sh.uniforms,{canopyL05:u.l05,canopyL06:u.l06,canopySceneView:u.view,canopyCoolDir:u.coolDir,canopySunDir:u.sunDir});
   sh.vertexShader='attribute vec3 canopyTransfer;varying vec3 vCanopyTransfer;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCanopyTransfer=canopyTransfer;');
   sh.fragmentShader='uniform float canopyL05,canopyL06,canopySceneView;uniform vec3 canopyCoolDir,canopySunDir;varying vec3 vCanopyTransfer;\n'+sh.fragmentShader.replace('#include <lights_fragment_begin>',chunk).replace('#include <aomap_fragment>','#include <aomap_fragment>\nif(canopyL05>.5&&canopySceneView>.5)reflectedLight.indirectDiffuse*=clamp(vCanopyTransfer.x,0.0,1.0);');
  };
  m.customProgramCacheKey=()=>oldKey()+'|RF local directional source transfer v1';m.needsUpdate=true;
 }
 const probe=()=>({ok:true,sourceGeometrySHA:cache.sourceGeometrySHA,transferSHA256:cache.transferSHA256,parts:receivers.length,vertices:cache.vertices,bytes:bytes.length,materials:[...materials].map(x=>x.name),directions:dirs.map(x=>x.toArray()),L05:u.l05.value===1,L06:u.l06.value===1,sceneView:u.view.value===1,scope:'RF only. Local actual triangle occlusion, original existing cool/sun direction, retained sun GPU shadows. L06 source map conductor fraction+F0 scoped to source-visible directional term; no altered source maps, geometry, emission or lights.'});
 return{ok:true,probe,set(l05,l06){u.l05.value=l05?1:0;u.l06.value=l06?1:0;return probe()},inspection(on){u.view.value=on?0:1},receivers};
}
export {sourceBind as canopySourceBind,directChunk as canopyDirectionalChunk};
