// Owner's boat reference: ETALON/boat/RealASCII3d.html. GPU surface candidate W1.
// World coordinates XZ in metres, shared host simulation time in seconds.
export const BOAT_WATER_GLSL = "float ivwBoatBand(vec2 p,float t){return sin(2.*p.y+.45*p.x-1.65*t)*sin(.7*p.x+.22*p.y+.48*t);}\nfloat ivwBoatWave(vec2 p,float t){return sin(3.4*p.y+.5*p.x-1.8*t);}\nfloat ivwReflectionShift(vec2 p,float t){return clamp(floor(sin(3.*p.y+1.7*t)*1.15+.5),-1.,1.);}\nfloat ivwReflectionMix(float wave){return .33+.12*wave;}\n";
export const waterShaderRule = Object.freeze({vertexAnchor:'// IVW_ASCII_VERTEX',fragmentAnchor:'// IVW_ASCII_FRAGMENT',position:'ivwRest',normal:'normal',color:'gl_FragColor.rgb'});
// Host supplies existing water mesh and advances one shared clock. No geometry creation.
export function createWaterMaterial(THREE,{depth=2.4,flow=[.28,-.67],fall=false,impact=null}={}){
  const uniforms={uTime:{value:0},uDepth:{value:depth},uFlow:{value:new THREE.Vector2(...flow)},uFall:{value:fall?1:0},uImpact:{value:new THREE.Vector2(...(impact??[0,0]))},uHasImpact:{value:impact?1:0},uReflection:{value:null},uHasReflection:{value:0},uReflectionMatrix:{value:new THREE.Matrix4()},uReflectionCell:{value:new THREE.Vector2(1,1)},uFogColor:{value:new THREE.Color('#14262f')}};
  const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:`
uniform float uTime,uFall; varying vec3 vWorld;
void main(){
 vec3 ivwRest=(modelMatrix*vec4(position,1.)).xyz;
 // IVW_ASCII_VERTEX
 vec3 p=ivwRest;
 if(uFall<.5){p.y+=.055*sin(2.*p.z+.45*p.x-1.65*uTime)+.035*sin(.7*p.x+.22*p.z+.48*uTime);}
 vWorld=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,fragmentShader:BOAT_WATER_GLSL+`
uniform float uTime,uDepth,uFall,uHasImpact,uHasReflection; uniform vec2 uFlow,uImpact,uReflectionCell;uniform sampler2D uReflection;uniform mat4 uReflectionMatrix;uniform vec3 uFogColor;varying vec3 vWorld;
void main(){
 vec2 p=vWorld.xz;float t=uTime,band=ivwBoatBand(p,t),wave=ivwBoatWave(p,t);
 vec2 q=p-uFlow*t;
 float foam=uHasImpact*exp(-dot(p-uImpact,p-uImpact)*.28)*(.60+.35*pow(sin(q.x*5.+q.y*6.),2.));
 vec3 c=mix(vec3(.15,.57,.52),vec3(.048,.24,.365),clamp(uDepth/3.5,0.,1.));
 c+=vec3(.12,.17,.18)*smoothstep(.79,.85,band)+.015*wave;
 float ca=pow(max(0.,sin(q.x*2.8+sin(q.y*2.7))*sin(q.y*3.1+sin(q.x*2.5))),5.)*exp(-uDepth*.65);c+=ca*.2;
 if(uFall>.5){float streak=sin(vWorld.x*15.+sin(vWorld.y*2.+t*1.2)*.8),rush=sin(vWorld.x*8.+sin(vWorld.y*2.1+t*.6))*sin(vWorld.y*5.+t*7.);c=mix(vec3(.15,.47,.56),vec3(.77,.91,.91),clamp(.45+.33*rush+.17*streak,0.,1.));}
 if(uHasReflection>.5&&uFall<.5&&wave>-.62){vec4 r=uReflectionMatrix*vec4(vWorld,1.);vec2 uv=r.xy/max(r.w,.0001)*.5+.5;uv.x+=ivwReflectionShift(p,t)*uReflectionCell.x;if(r.w>0.&&all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))c=mix(c,texture2D(uReflection,uv).rgb,ivwReflectionMix(wave));}
 c=mix(c,vec3(.77,.92,.88),clamp(foam*.8,0.,1.));c=mix(c,uFogColor,smoothstep(21.,91.,distance(cameraPosition,vWorld))*.55);
 gl_FragColor=vec4(c,1.);
 // IVW_ASCII_FRAGMENT
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 material.userData.asciiMaterial='water';material.userData.ivwWater=true;
 return {material, setTime(seconds){if(Number.isFinite(seconds))uniforms.uTime.value=seconds;},setReflection(texture,matrix,cellUV){uniforms.uReflection.value=texture;uniforms.uHasReflection.value=texture?1:0;if(matrix)uniforms.uReflectionMatrix.value.copy(matrix);if(cellUV)uniforms.uReflectionCell.value.copy(cellUV);}};
}
export function resolveWaterShader(material){return material?.userData?.ivwWater?waterShaderRule:null;}
