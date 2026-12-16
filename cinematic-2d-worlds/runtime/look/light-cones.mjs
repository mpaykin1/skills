// Living Light: depth-tested, world-anchored atmospheric light shafts.
// The existing PointLights remain the sole lighting authority.
const vertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv=uv;
  vec4 world=modelMatrix*vec4(position,1.);
  vWorld=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime,uPhase,uPower,uDust;
varying vec2 vUv;
varying vec3 vWorld;
float hash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*0.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
    mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
void main() {
  float h=1.-vUv.y;
  float r=mix(0.045,0.98,h);
  float x=abs(vUv.x*2.-1.)/r;
  float edge=1.-smoothstep(0.18,1.,x);
  float endFade=smoothstep(0.,0.035,h)*(1.-smoothstep(0.77,1.,h));
  float attenuation=1./(1.+4.*h*h);
  vec2 p=vec2(vWorld.x*0.85,vWorld.y*1.2)+vec2(uTime*0.10,-uTime*0.065+uPhase);
  float mist=0.65+0.35*noise(p);
  float flicker=0.96+0.04*sin(uTime*1.7+uPhase);
  float dust=0.;
  if(uDust>0.5){
    vec2 cells=vUv*vec2(18.,24.)+vec2(-uTime*0.18,uTime*0.43);
    vec2 id=floor(cells), local=fract(cells);
    vec2 offset=vec2(hash(id+3.1),hash(id+9.7))*0.54+0.23;
    dust=(1.-smoothstep(0.035,0.12,length(local-offset)))
      *step(0.73,hash(id+13.2));
  }
  float a=edge*endFade*attenuation*flicker*uPower*(0.28*mist+0.22*dust);
  gl_FragColor=vec4(uColor,clamp(a,0.,0.36));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export default {
  id:"light-cones",
  order:40,
  install(ctx) {
    const {THREE,scene,chunk}=ctx;
    const lamps=(chunk.lights||[]).filter(l=>l.position?.length===3);
    const shared=ctx.look.shared;
    if(!Array.isArray(shared.lights)) shared.lights=[];
    // Publish positions for rain-lit and other consumers; retain prior entries.
    for(const l of lamps){
      if(!shared.lights.some(x=>x.position?.length===3 &&
        x.position.every((v,i)=>Math.abs(v-l.position[i])<0.01))){
        shared.lights.push({position:[...l.position],color:l.color,radius:11});
      }
    }
    const geometry=new THREE.PlaneGeometry(1,1);
    const beams=lamps.map((lamp,index)=>{
      const [x,y,z]=lamp.position;
      const length=Math.max(0.5,y-0.06);
      const width=Math.max(0.6,length*1.25);
      const material=new THREE.ShaderMaterial({
        vertexShader:vertex,fragmentShader:fragment,
        transparent:true,depthTest:true,depthWrite:false,
        side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
        uniforms:{
          uColor:{value:new THREE.Color(lamp.color||"#ffad66")},
          uTime:{value:0},uPhase:{value:index*1.9},
          uPower:{value:Math.min(1,Math.max(0,(lamp.intensity??18)/18))},
          uDust:{value:1}
        }
      });
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name="living-light-shaft-"+index;
      mesh.position.set(x,y-length/2,z);
      mesh.scale.set(width,length,1);
      scene.add(mesh);
      return {mesh,material,x,z};
    });
    let time=0;
    return {
      update(dt,t){
        time+=Math.min(0.05,Math.max(0,dt));
        const camera=ctx.camera;
        const tier=ctx.tier;
        for(const {mesh,material,x,z} of beams){
          const dx=camera.position.x-x,dz=camera.position.z-z;
          // One vertical shaft per lamp; no multiple additive intersections.
          mesh.rotation.y=camera.isOrthographicCamera
            ? Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10])
            : Math.atan2(dx,dz);
          mesh.visible=tier>0 && Math.abs(dx)<48;
          material.uniforms.uTime.value=Number.isFinite(t)?t:time;
          material.uniforms.uDust.value=tier===2?1:0;
        }
      },
      dispose(){
        for(const {mesh,material} of beams){scene.remove(mesh);material.dispose();}
        geometry.dispose();
      }
    };
  }
};
