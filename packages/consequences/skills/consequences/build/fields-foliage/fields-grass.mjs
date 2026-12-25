// User donor: Живые поля и стаи, SHA e8c31af075d8f09b4c06e873f77ce48ff60b5814312e0631d56d1af5359c6a99.
// MOTION.grass=1: exact wind field and quadratic anchored bend, adapted to tangents of a sphere.
// Reuses the 360 existing instanced blades; no per-instance CPU/frame updates or extra draw calls.
const WIND = `
float raHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float raNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(raHash(i),raHash(i+vec2(1,0)),f.x),mix(raHash(i+vec2(0,1)),raHash(i+vec2(1,1)),f.x),f.y);
}
// Порыв ветра идёт волной по миру. xy — сдвиг, z — сила порыва (для блеска).
vec3 raWind(vec2 worldXZ,float seconds,vec2 direction,float scale,float speed){
  vec2 dir=direction/max(length(direction),.0001); vec2 p=worldXZ*max(scale,.0001)-dir*seconds*speed;
  float n=.5*(raNoise(p)+raNoise(p*2.+vec2(17.3,9.1))); float g=smoothstep(.15,.95,n); g*=g;
  return vec3(dir*n*g,g);
}
// Корень стоит, верхушка гнётся: сдвиг растёт как квадрат высоты.
vec3 raBend(vec3 p,vec3 wind,float h,float amplitude,float stiffness){
  h=clamp(h,0.,1.); vec2 d=wind.xy*amplitude*h*h/max(stiffness,.1); return p+vec3(d.x,0.,d.y);
}
`;
const BEND = `
#ifdef USE_INSTANCING
 if(conseqGrassEnabled>0.){
  vec3 origin=instanceMatrix[3].xyz;
  vec3 side=normalize(instanceMatrix[0].xyz);
  vec3 front=normalize(instanceMatrix[2].xyz);
  // Cone spans -0.055 to +0.055. h=0 keeps the root stationary.
  float h=clamp((position.y+.055)/.11,0.,1.);
  float phase=raHash(origin.xz);
  vec3 w=raWind(origin.xz,conseqGrassTime,vec2(1.,.38),.73,.65);
  vec3 away=origin-conseqGrassHero;
  vec2 along=vec2(dot(away,side),dot(away,front));
  float nearHero=exp(-dot(away,away)*4.7)*conseqGrassWalking;
  float ff=sin(origin.x*.6+origin.z*.7+conseqGrassTime*1.65+phase*6.28);
  float gg=sin(origin.z*1.9-origin.x*.48+conseqGrassTime*2.7+phase*10.);
  vec3 tangentWind=vec3(vec2(dot(vec3(w.x,0.,w.y),side),dot(vec3(w.x,0.,w.y),front)),w.z);
  vec3 bending=raBend(vec3(0.),tangentWind,h,.062,.55+phase*.8);
  bending.xz+=h*h*.016*vec2(ff,gg)+normalize(along+.001)*nearHero*h*h*.077;
  bending.y=-position.y*nearHero*h*h*.57;
  transformed+=conseqGrassEnabled*bending;
 }
#endif
`;
export function mountFieldsGrass(T,grass){
 const u={conseqGrassTime:{value:0},conseqGrassHero:{value:new T.Vector3()},conseqGrassWalking:{value:0},conseqGrassEnabled:{value:0}};
 const m=grass.material,old=m.onBeforeCompile;
 m.onBeforeCompile=function(shader,renderer){
  old.call(this,shader,renderer);
  if(!shader.vertexShader.includes('#include <begin_vertex>'))throw Error('Fields grass shader anchor missing');
  Object.assign(shader.uniforms,u);
  shader.vertexShader='uniform float conseqGrassTime,conseqGrassWalking,conseqGrassEnabled;uniform vec3 conseqGrassHero;\n'+WIND+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+BEND);
 };
 m.customProgramCacheKey=()=> 'consequences-fields-grass-r1';
 let enabled=0;
 return {frame(dt,time,hero,walk,unlocked){
   enabled=unlocked?Math.min(1,enabled+dt*1.6):Math.max(0,enabled-dt*2);
   u.conseqGrassEnabled.value=enabled;
   if(enabled>0){u.conseqGrassTime.value=time;u.conseqGrassHero.value.copy(hero);u.conseqGrassWalking.value=walk?1:0;}
  },status:()=>({enabled:u.conseqGrassEnabled.value,time:u.conseqGrassTime.value,instances:grass.count,walking:u.conseqGrassWalking.value})};
}
