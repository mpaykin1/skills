export function installLighting(THREE,scene,camera,{seed=1,particles=180}={}){
 const ambient=new THREE.HemisphereLight(0x889ab4,0x39291e,.22);scene.add(ambient);
 scene.fog=new THREE.FogExp2(0x151719,.035);
 const lamp=new THREE.SpotLight(0xffdfaa,85,19,.39,.65,2);
 lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.camera.near=.15;lamp.shadow.camera.far=19;lamp.shadow.bias=-.00015;lamp.shadow.normalBias=.025;
 scene.add(lamp,lamp.target);
 let state=seed>>>0;const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const n=Math.max(0,Math.min(600,Math.floor(particles)||0)),data=new Float32Array(n*3),vel=new Float32Array(n);
 for(let i=0;i<n;i++){data[i*3]=(rnd()-.5)*8;data[i*3+1]=rnd()*3;data[i*3+2]=(rnd()-.5)*12;vel[i]=.025+rnd()*.05;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(data,3));
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{lampPos:{value:new THREE.Vector3()},lampDir:{value:new THREE.Vector3()},enabled:{value:1}},vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(9./max(1.,-v.z),1.,4.);}`,fragmentShader:`uniform vec3 lampPos,lampDir;uniform float enabled;varying vec3 p;void main(){vec3 d=p-lampPos;float r=length(d);float cone=smoothstep(.91,.98,dot(normalize(d+vec3(.0001)),lampDir));float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.83,.73,.57,a*cone*enabled*.4/(1.+r*.15));}`});
 const dust=new THREE.Points(geo,mat);dust.frustumCulled=false;scene.add(dust);
 const pos=new THREE.Vector3(),dir=new THREE.Vector3();let enabled=true,t=0;
 return {setEnabled(v){enabled=!!v;lamp.visible=enabled;mat.uniforms.enabled.value=enabled?1:0;},update(dt){dt=Math.max(0,Math.min(.05,dt||0));t+=dt;camera.getWorldPosition(pos);camera.getWorldDirection(dir);lamp.position.copy(pos);lamp.position.y-=.12;lamp.target.position.copy(pos).addScaledVector(dir,10);lamp.intensity=85*(1+.012*Math.sin(t*17));mat.uniforms.lampPos.value.copy(lamp.position);mat.uniforms.lampDir.value.copy(dir);for(let i=0;i<n;i++){const j=i*3;data[j]+=.02*Math.sin(t*.5+i)*dt;data[j+1]+=vel[i]*dt;if(data[j+1]>3)data[j+1]=.05;while(data[j+2]<pos.z-6)data[j+2]+=12;while(data[j+2]>pos.z+6)data[j+2]-=12;}geo.attributes.position.needsUpdate=true;},dispose(){scene.remove(lamp,lamp.target,ambient,dust);geo.dispose();mat.dispose();lamp.dispose();}};
}
