// Port of the owner's Fields & Flocks billboard mode 34 (motion k=4). One GPU draw; no point lights.
// Local Y is the pond's radial normal; X/Z form its tangent plane. Scale the donor's units into this world.
export function mountPondFireflies(T, root){
 const N=32,p=new Float32Array(N*3),pairs=new Float32Array(N*2);let rand=911;
 const R=()=>((rand=(Math.imul(1664525,rand)+1013904223)>>>0)/4294967296);
 for(let i=0;i<N;i++){const a=R()*Math.PI*2,r=.18+.18*R();p.set([Math.cos(a)*r,.045+R()*.07,Math.sin(a)*r*.78],i*3);pairs.set([R(),.095+.14*R()],i*2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('phaseRate',new T.BufferAttribute(pairs,2));
 const u={clock:{value:0},night:{value:0},pixelScale:{value:480}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false,vertexShader:`attribute vec2 phaseRate; uniform float clock,night,pixelScale; varying float vFireflyPulse;
 void main(){float s=phaseRate.x,q=fract(clock*phaseRate.y+s);vec3 a=position+.103*vec3(sin(q*6.+s*15.)*.5,q*2.5,cos(q*6.+s*15.)*.5);vec4 mv=modelViewMatrix*vec4(a,1.);
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp(pixelScale*.105/max(.1,-mv.z),1.,12.)*night;vFireflyPulse=sin(q*3.14159);}`,
 fragmentShader:`varying float vFireflyPulse;void main(){float a=pow(max(0.,1.-length(gl_PointCoord*2.-1.)),2.)*vFireflyPulse;if(a<.004)discard;gl_FragColor=vec4(1.,.815,.36,a);}`});
 const swarm=new T.Points(g,m);swarm.visible=false;swarm.frustumCulled=false;swarm.renderOrder=2;root.add(swarm);
 let draws=0,active=false;swarm.onAfterRender=()=>{draws++};
 return {frame(t,n,earned,h){active=!!earned&&n>.67;swarm.visible=active;if(active){u.clock.value=t;u.night.value=n;u.pixelScale.value=h}},
  status(){const a=(u.clock.value*pairs[1]+pairs[0])%1;return {mode:34,draws,live:active?N:0,night:u.night.value,clock:u.clock.value,sampleLife:+a.toFixed(4)}},
  dispose(){root.remove(swarm);g.dispose();m.dispose()}};
}
