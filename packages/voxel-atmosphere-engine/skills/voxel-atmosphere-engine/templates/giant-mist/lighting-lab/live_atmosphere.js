import * as T from 'three';
// Earthlike single scattering, distances in km. No atmospheric texture dependency.
// Numerical integration is restricted to the sky; local air uses an analytic column integral.
export const liveSkyGLSL=`
uniform float liveScatter;
uniform vec3 physicalSun;
const vec3 BETA_R=vec3(.005802,.013558,.0331);
const vec3 BETA_M=vec3(.004);
const float PLANET=6360.,TOP=6420.;
float heightAt(vec3 p){return max(length(p)-PLANET,0.);}
vec2 airDensity(vec3 p){float h=heightAt(p);return exp(-h/vec2(8.,1.2));}
float exitAt(vec3 p,vec3 d,float r){float b=dot(p,d);return -b+sqrt(max(0.,b*b+r*r-dot(p,p)));}
bool blocked(vec3 p,vec3 d){float b=dot(p,d),disc=b*b+PLANET*PLANET-dot(p,p);return b<0.&&disc>0.&&(-b-sqrt(disc))>0.;}
vec2 sunColumn(vec3 p,vec3 d){
 float len=exitAt(p,d,TOP);vec2 od=vec2(0.);
 for(int j=0;j<4;j++){float a=float(j)/4.,b=float(j+1)/4.;a*=a;b*=b;od+=airDensity(p+d*(len*(a+b)*.5))*(len*(b-a));}
 return od;
}
vec3 integrateSky(vec3 d,vec3 light){
 d.y=max(.002,d.y);d=normalize(d);
 vec3 p=vec3(0.,PLANET+.025,0.);float len=exitAt(p,d,TOP);
 vec2 viewOD=vec2(0.);vec3 ray=vec3(0.),mie=vec3(0.);
 for(int i=0;i<8;i++){
  float a=float(i)/8.,b=float(i+1)/8.;a*=a;b*=b;float ds=len*(b-a);
  vec3 x=p+d*(len*(a+b)*.5);vec2 den=airDensity(x),halfOD=viewOD+den*ds*.5;
  if(!blocked(x,light)){vec2 tau=halfOD+sunColumn(x,light);vec3 trans=exp(-BETA_R*tau.x-BETA_M*1.1*tau.y);ray+=trans*den.x*ds;mie+=trans*den.y*ds;}
  viewOD+=den*ds;
 }
 float mu=dot(d,light),pr=3./(16.*3.14159265)*(1.+mu*mu),g=.76;
 float pm=(1.-g*g)/(4.*3.14159265*pow(max(.04,1.+g*g-2.*g*mu),1.5));
 return 18.*(ray*BETA_R*pr+mie*BETA_M*pm);
}
`;
export function createLiveAerialPerspective(){
 const uniforms={liveAirEnabled:{value:1},airSun:{value:new T.Vector3(0,1,0)},airTint:{value:new T.Color(0x86b7ad)},airExtinction:{value:.013},airDay:{value:1}};
 const attached=new WeakSet();
 function attach(material){
  if(!material||attached.has(material)||!material.isMeshStandardMaterial)return;
  attached.add(material);
  const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey.bind(material),key=priorKey();
  material.onBeforeCompile=function(shader,renderer){
   previous?.call(this,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='varying vec3 vAirWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
   vec4 airPosition=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   airPosition=instanceMatrix*airPosition;
   #endif
   vAirWorld=(modelMatrix*airPosition).xyz;`);
   shader.fragmentShader=`varying vec3 vAirWorld;uniform float liveAirEnabled,airExtinction,airDay;uniform vec3 airSun,airTint;\n`+shader.fragmentShader.replace('#include <fog_fragment>',`
   #ifdef USE_FOG
   if(liveAirEnabled>.5){
     vec3 delta=vAirWorld-cameraPosition;float distanceAir=max(.001,length(delta));
     float a=max(cameraPosition.y,0.),b=max(vAirWorld.y,0.),k=.055;
     float h=k*(b-a);
     float column=distanceAir*exp(-k*a)*(abs(h)<.001?1.-.5*h:(1.-exp(-h))/h);
     float mu=dot(delta/distanceAir,airSun);
     float phaseR=.75*(1.+mu*mu),g=.4;
     float phaseM=(1.-g*g)/pow(max(.08,1.+g*g-2.*g*mu),1.5);
     vec3 Tair=exp(-airExtinction*column*vec3(.90,1.,1.12));
     vec3 Lair=airTint*(.84+.10*phaseR+.07*min(2.5,phaseM)*airDay);
     gl_FragColor.rgb=gl_FragColor.rgb*Tair+Lair*(1.-Tair);
   }else{
    #include <fog_fragment>
   }
   #endif`);
  };
  material.customProgramCacheKey=()=>key+'|live-aerial-v1';
  material.needsUpdate=true;
 }
 return {attachScene(scene){scene.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])attach(m);}});},uniforms,setEnabled(v){uniforms.liveAirEnabled.value=v?1:0;},update(sun,tint,day){uniforms.airSun.value.copy(sun).normalize();uniforms.airTint.value.copy(tint);uniforms.airDay.value=day;uniforms.airExtinction.value=.019-.003*day;}};
}
