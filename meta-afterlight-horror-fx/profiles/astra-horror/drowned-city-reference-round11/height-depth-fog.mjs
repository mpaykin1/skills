// Original A02 metric atmospheric extinction. No postprocess blanket or screen plane.
// Mesh shaders integrate extinction along the actual world-space ray (including instance pose).
export function installHeightDepthFog(T,root,{tiers,waterLevel=.225,legacyFog}){
if(!Array.isArray(tiers)||tiers.length!==4)throw Error('fog requires four actual city terrace descriptors');
const u={mode:{value:1},debug:{value:0},level:{value:waterLevel},tierZ:{value:new T.Vector4(...tiers.map(t=>t.z+t.depth*.35))},tierY:{value:new T.Vector4(...tiers.map(t=>t.height+.8))},strength:{value:1},nearColor:{value:new T.Color(0x2b3b40)},farColor:{value:new T.Color().setRGB(.075,.115,.146)}};
const vertexHeader='varying vec3 vMetaFogWorld;\n',vertexWorld=`#include <project_vertex>
#ifdef USE_FOG
 vec4 metaLocal=vec4(transformed,1.0);
 #ifdef USE_BATCHING
 metaLocal=batchingMatrix*metaLocal;
 #endif
 #ifdef USE_INSTANCING
 metaLocal=instanceMatrix*metaLocal;
 #endif
 vMetaFogWorld=(modelMatrix*metaLocal).xyz;
#endif`;
const header=`
varying vec3 vMetaFogWorld;
uniform float metaFogMode,metaFogDebug,metaFogLevel,metaFogStrength;
uniform vec4 metaFogTierZ,metaFogTierY;
uniform vec3 metaFogNearColor,metaFogFarColor;
// Bounded 8 midpoint samples along physical view segment. Finite distance, metric height,
// source terrain intervals. No fake global color correction.
float metaFogDensity(vec3 p){
 float h=max(0.,p.y-metaFogLevel);
 float basin=1.-smoothstep(31.,48.,-p.z);

 float ground=.026*exp(-h/1.06)*basin;
 float mouth=.042*(1.-smoothstep(4.,19.,abs(p.z+29.)))*exp(-h/1.42);
 float aerial=.006*smoothstep(26.,76.,-p.z);
 float tier=0.;
 for(int i=0;i<4;i++){
   float dz=abs(p.z-metaFogTierZ[i]),dy=abs(p.y-metaFogTierY[i]);
   tier+=(1.-smoothstep(1.0,10.0,dz))*(1.-smoothstep(.3,4.8,dy))*.020;
 }
 return .00165+ground+mouth+aerial+tier;
}
float metaFogIntegral(vec3 endpoint){
 if(endpoint.y<metaFogLevel-.012)return 0.; // below-water receiver remains authored water optics
 vec3 d=endpoint-cameraPosition;float distanceToEye=length(d);
 if(distanceToEye<.001)return 0.;
 if(metaFogMode>1.5)return .013*distanceToEye; // negative uniform equal-density control
 // Exact analytical exponential integral across near flood basin; no tier sampling needed.
 if(min(cameraPosition.z,endpoint.z)>-10. && cameraPosition.y>=metaFogLevel && endpoint.y>=metaFogLevel){
  float a=(cameraPosition.y-metaFogLevel)/1.06,b=(endpoint.y-metaFogLevel)/1.06,dy=b-a;
  float h=abs(dy)<.0001?exp(-.5*(a+b)):(exp(-a)-exp(-b))/dy;
  return distanceToEye*(.00165+.026*h);
 }
 float total=0.;
 for(int j=0;j<8;j++){
  vec3 p=cameraPosition+d*((float(j)+.5)/8.);
  // Reflector virtual camera is below the plane: fold the air path at physical water level.
  if(cameraPosition.y<metaFogLevel)p.y=metaFogLevel+abs(p.y-metaFogLevel);
  total+=metaFogDensity(p);
 }
 return total*distanceToEye*.125;
}
// Single-scatter ambient radiance from the scene's actual authored horizon sky color.
// The open station mouth admits more sky radiance; the close sheltered arcade does not.
vec3 metaFogRadiance(vec3 p){
 float openness=smoothstep(12.,35.,-p.z);
 float lower=1.-smoothstep(1.5,6.,p.y-metaFogLevel);
 return mix(metaFogNearColor,metaFogFarColor,openness*(.72+.28*lower));
}
vec4 metaFogOptical(vec3 endpoint){
 if(endpoint.y<metaFogLevel-.012)return vec4(0.,0.,0.,1.);
 vec3 d=endpoint-cameraPosition;float len=length(d);
 if(len<.001)return vec4(0.,0.,0.,1.);
 if(metaFogMode>1.5 || (min(cameraPosition.z,endpoint.z)>-10. && cameraPosition.y>=metaFogLevel && endpoint.y>=metaFogLevel)){
  float tr=exp(-metaFogIntegral(endpoint)*metaFogStrength);
  return vec4(metaFogRadiance(.5*(cameraPosition+endpoint))*(1.-tr),tr);
 }
 float tr=1.;vec3 radiance=vec3(0.);
 for(int j=0;j<8;j++){
  vec3 p=cameraPosition+d*((float(j)+.5)/8.);
  if(cameraPosition.y<metaFogLevel)p.y=metaFogLevel+abs(p.y-metaFogLevel);
  float a=1.-exp(-metaFogDensity(p)*len*.125*metaFogStrength);
  radiance+=tr*a*metaFogRadiance(p);tr*=1.-a;
 }
 return vec4(radiance,tr);
}
`;
const blend=`#ifdef USE_FOG
 if(metaFogMode>.5){
  vec4 atmosphere=metaFogOptical(vMetaFogWorld);
  gl_FragColor.rgb=gl_FragColor.rgb*atmosphere.a+atmosphere.rgb;

 }
#endif
#include <tonemapping_fragment>`;
const debugOutput=`#include <colorspace_fragment>
#ifdef USE_FOG
 if(metaFogDebug>.5&&metaFogMode>.5){
  float tau=metaFogIntegral(vMetaFogWorld)*metaFogStrength;
  gl_FragColor.rgb=vec3(clamp(1.-exp(-tau),0.,1.),clamp((vMetaFogWorld.y-metaFogLevel)/25.,0.,1.),clamp(length(vMetaFogWorld-cameraPosition)/100.,0.,1.));
 }
#endif`;
const mats=new Set(),unsupported=new Set();let meshes=0,instanced=0;
root.traverse(o=>{if(!o.isMesh)return;meshes++;if(o.isInstancedMesh)instanced++;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m||mats.has(m)||m.fog===false)continue;if(m.isShaderMaterial||m.isRawShaderMaterial){unsupported.add(m.name||m.type);continue;}mats.add(m);const old=m.onBeforeCompile,oldKey=m.customProgramCacheKey.bind(m);m.onBeforeCompile=function(sh,renderer){old.call(this,sh,renderer);if(!sh.vertexShader.includes('#include <project_vertex>')||!sh.fragmentShader.includes('#include <fog_fragment>'))throw Error('fog material missing canonical shader anchors: '+m.name);Object.assign(sh.uniforms,{metaFogMode:u.mode,metaFogDebug:u.debug,metaFogLevel:u.level,metaFogTierZ:u.tierZ,metaFogTierY:u.tierY,metaFogStrength:u.strength,metaFogNearColor:u.nearColor,metaFogFarColor:u.farColor});sh.vertexShader=vertexHeader+sh.vertexShader.replace('#include <project_vertex>',vertexWorld);sh.fragmentShader=header+sh.fragmentShader.replace('#include <tonemapping_fragment>',blend).replace('#include <fog_fragment>','').replace('#include <colorspace_fragment>',debugOutput);};m.customProgramCacheKey=()=>oldKey()+'|a02 metric fog v1';m.needsUpdate=true;}});
const smooth=(a,b,x)=>{let f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)};
function density(p){let h=Math.max(0,p[1]-waterLevel),basin=1-smooth(31,48,-p[2]),ground=.026*Math.exp(-h/1.06)*basin,mouth=.042*(1-smooth(4,19,Math.abs(p[2]+29)))*Math.exp(-h/1.42),aerial=.006*smooth(26,76,-p[2]),tier=0;for(let i=0;i<4;i++)tier+=(1-smooth(1,10,Math.abs(p[2]-u.tierZ.value.getComponent(i))))*(1-smooth(.3,4.8,Math.abs(p[1]-u.tierY.value.getComponent(i))))*.020;return .00165+ground+mouth+aerial+tier}
function probeRay(a,b,mode=1){if(b[1]<waterLevel-.012)return 0;let d=b.map((x,i)=>x-a[i]),len=Math.hypot(...d);if(mode===2)return .013*len;if(Math.min(a[2],b[2])>-10&&a[1]>=waterLevel&&b[1]>=waterLevel){let h0=(a[1]-waterLevel)/1.06,h1=(b[1]-waterLevel)/1.06,dy=h1-h0;return len*(.00165+.026*(Math.abs(dy)<1e-4?Math.exp(-.5*(h0+h1)):(Math.exp(-h0)-Math.exp(-h1))/dy))}let sum=0;for(let j=0;j<8;j++){let q=a.map((x,i)=>x+d[i]*(j+.5)/8);if(a[1]<waterLevel)q[1]=waterLevel+Math.abs(q[1]-waterLevel);sum+=density(q)}return sum*len/8}
function inspect(){return{mode:u.mode.value,debug:u.debug.value,materialCount:mats.size,meshes,instanced,unsupported:[...unsupported],waterLevel,tierZ:u.tierZ.value.toArray(),tierY:u.tierY.value.toArray(),rays:{near:probeRay([0,1.48,8.45],[0,1.48,6]),low:probeRay([0,1.48,8.45],[0,.6,-20]),high:probeRay([0,8,8.45],[0,8,-20]),tier:probeRay([0,1.48,8.45],[0,10,-62]),underwater:probeRay([0,1.48,8.45],[0,.1,2])},scope:'actual opaque/transparent mesh world positions and reflected virtual view folded at water; no direct water surface shader edit, no dynamic local light scattering, custom unwrapped shaders excluded.'}}
return{mode(v){if(![0,1,2].includes(v))throw Error('invalid fog mode');u.mode.value=v;},debug(v){u.debug.value=v?1:0},inspect,probeRay};
}
