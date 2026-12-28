// Fullscreen overlay; requires a depth texture from the opaque scene rendered
// with the same camera. Surface shadows require a separate light-space visibility map.
export function createVolumetric(THREE,{depthTexture,camera,steps=24}){
 if(!depthTexture)throw new Error('Opaque depth texture required');
 const uniforms={depthTex:{value:depthTexture},invProjection:{value:camera.projectionMatrixInverse.clone()},cameraWorld:{value:camera.matrixWorld.clone()},lampPos:{value:new THREE.Vector3()},lampDir:{value:new THREE.Vector3(0,0,-1)},density:{value:.035},enabled:{value:1}};
 const material=new THREE.ShaderMaterial({uniforms,defines:{STEPS:Math.max(8,Math.min(64,Math.floor(steps)||24))},transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 uv0;uniform sampler2D depthTex;uniform mat4 invProjection,cameraWorld;uniform vec3 lampPos,lampDir;uniform float density,enabled;
 void main(){
 float depth=texture2D(depthTex,uv0).r;
 vec4 v=invProjection*vec4(uv0*2.-1.,depth*2.-1.,1.);
 vec3 endpoint=(cameraWorld*vec4(v.xyz/v.w,1.)).xyz;
 vec3 origin=cameraWorld[3].xyz;vec3 delta=endpoint-origin;
 float len=min(length(delta),18.);vec3 ray=normalize(delta+vec3(.000001));
 float ds=len/float(STEPS),sum=0.;
 float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 for(int i=0;i<STEPS;i++){float t=(float(i)+jitter)*ds;vec3 p=origin+ray*t;vec3 q=p-lampPos;float r=length(q);float cone=smoothstep(.925,.98,dot(normalize(q+vec3(.00001)),lampDir));sum+=cone*exp(-density*t)*density*ds/(1.+r*r*.12);}
 gl_FragColor=vec4(vec3(1.,.82,.58)*sum*enabled,1.);
 }`});
 const geometry=new THREE.PlaneGeometry(2,2),mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;
 return {mesh,update({position,direction,active=true}){camera.updateMatrixWorld();uniforms.invProjection.value.copy(camera.projectionMatrixInverse);uniforms.cameraWorld.value.copy(camera.matrixWorld);uniforms.lampPos.value.copy(position);uniforms.lampDir.value.copy(direction).normalize();uniforms.enabled.value=active?1:0;},dispose(){geometry.dispose();material.dispose();}};
}
