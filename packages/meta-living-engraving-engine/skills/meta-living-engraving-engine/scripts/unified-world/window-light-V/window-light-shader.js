// Actual source-visible texture atlas. Fragment contribution strictly zero without an outward aperture ray.
const VGLSL=`
uniform sampler2D uVLightTex;
uniform sampler2D uVLightDepth;
uniform vec4 uVLightOrigin[8];
uniform vec4 uVLightPlane[8];
uniform vec4 uVLightAxis[8];
uniform float uVLightEnable;
uniform float uVLightRange[8];
vec3 vWindowResponse(vec3 p,vec3 norm,vec3 view,float rough,out vec3 spec){
 spec=vec3(0.);if(uVLightEnable<.5)return vec3(0.);
 float result=0.,resultSpec=0.;
 for(int i=0;i<8;i++){
  vec4 origin=uVLightOrigin[i];if(origin.w<=0.)continue;
  vec4 plane=uVLightPlane[i],axis=uVLightAxis[i];
  vec3 outN=vec3(axis.x,0.,axis.y),outU=vec3(axis.y,0.,-axis.x),d=p-origin.xyz;
  float den=dot(d,outN),pd=dot(plane.xyz-origin.xyz,outN);
  if(den<=pd+.006)continue;
  float len=length(d),range=uVLightRange[i];
  if(len>=range)continue;
  vec3 hit=origin.xyz+d*(pd/den)-plane.xyz;
  vec2 uv=vec2(dot(hit,outU)/(2.*plane.w),hit.y/(2.*axis.z))+.5;
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
  vec2 tile=vec2(mod(axis.w,8.),floor(axis.w/8.));
  vec2 texuv=(tile*24.+clamp(uv*24.,vec2(.5),vec2(23.5)))/192.;
  float trans=texture2D(uVLightTex,texuv).r;if(trans<=.001)continue;vec2 packedDepth=texture2D(uVLightDepth,texuv).rg;float depth=(packedDepth.x*65280.+packedDepth.y*255.)/65535.*range;float bias=.12+.045*len;trans*=1.-smoothstep(depth+bias,depth+bias+.18,len);
  vec3 lightDir=-d/max(len,.0001),N=normalize(norm);float lam=max(0.,dot(N,lightDir));
  float fade=1.-smoothstep(range*.67,range,len),I=trans*origin.w/(len*len+.18)*fade;
  result+=I*lam;
  if(lam>0.&&rough<.99){vec3 h=normalize(lightDir+view);float shine=pow(max(0.,dot(N,h)),mix(70.,4.,clamp(rough,0.,1.)));resultSpec+=I*sqrt(lam)*shine*(1.-rough)*.32;}
 }
 spec=vec3(1.,.57,.27)*min(resultSpec,.55);return vec3(1.,.46,.16)*min(result,1.25);
}
vec3 vWindowIrradiance(vec3 p,vec3 n){vec3 s;return vWindowResponse(p,n,vec3(0.,1.,0.),1.,s);}
`;
function VCompile(shader,material){
 if(material.userData.noVLight)return;
 Object.assign(shader.uniforms,VSTEP.uniforms);
 shader.fragmentShader=VGLSL+'\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`vec3 vSpec;vec3 vDiff=vWindowResponse(engravingWorld,inverseTransformDirection(normal,viewMatrix),normalize(cameraPosition-engravingWorld),roughnessFactor,vSpec);outgoingLight+=diffuseColor.rgb*(1.-metalnessFactor)*vDiff+mix(vec3(.04),diffuseColor.rgb,metalnessFactor)*vSpec;\n#include <opaque_fragment>`);
}
function VCustom(material){
 if(!material?.fragmentShader||material.userData.vSpill)return;
 const marker='vec3 c=inspected>.5?obj:hazeColor(cameraPosition,vp,obj);';
 if(!material.fragmentShader.includes(marker))throw Error('custom light receiver marker missing');
 material.fragmentShader=VGLSL+'\n'+material.fragmentShader.replace(marker,'obj+=max(base,vec3(.035))*vWindowIrradiance(vp,n)*1.8;'+marker);
 Object.assign(material.uniforms,VSTEP.uniforms);material.needsUpdate=true;material.userData.vSpill=true;
}
