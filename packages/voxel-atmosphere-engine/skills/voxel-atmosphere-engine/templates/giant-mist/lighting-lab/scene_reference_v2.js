import * as T from 'three';
import {WebGLPathTracer,GradientEquirectTexture} from 'three-gpu-pathtracer';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGiantMist} from './giant_mist.js';
const canvas=document.querySelector('canvas'), status=document.querySelector('#status');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,160);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1,760/Math.max(innerWidth,innerHeight)));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
scene.background=new T.Color(0x86b7ad);scene.fog=new T.FogExp2(0x86b7ad,.020);
const sky=new T.Mesh(new T.SphereGeometry(80,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p;void main(){vec3 d=normalize(p);float r=length(vec2(d.x*.85,(d.y-.19)*1.5));float halo=exp(-2.8*r*r);vec3 c=mix(vec3(.045,.115,.13),vec3(.28,.53,.46),halo);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));sky.renderOrder=-100;scene.add(sky);
scene.add(new T.HemisphereLight(0x92b8c9,0x0b181c,.85));
const moon=new T.DirectionalLight(0xa9dfd5,2.0);moon.position.set(-9,22,-16);scene.add(moon);
const rim=new T.DirectionalLight(0x83aab9,1.25);rim.position.set(10,7,4);scene.add(rim);
let seed=214;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function h(x,z){return .22*Math.sin(x*.31+z*.18)+.16*Math.cos(z*.49)+.08*Math.sin(x*1.28+z*.84)+Math.max(0,Math.abs(x)-7)*.085;}
const terrain=new T.PlaneGeometry(150,150,40,40);terrain.rotateX(-Math.PI/2);const a=terrain.attributes.position,colors=[];
for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,h(x,z)-.32);const q=.6+rnd()*.65;colors.push(.009*q,.018*q,.024*q);}
terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));
function rockGeo(){const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.12*Math.sin(8*x+3*z)*Math.cos(9*y-4*z);p.setXYZ(i,x*r,y*r,z*r)}g.computeVertexNormals();return g;}
const rockMat=new T.MeshStandardMaterial({color:0x101c22,roughness:1,flatShading:true}),rocks=new T.InstancedMesh(rockGeo(),rockMat,80),dummy=new T.Object3D();
for(let i=0;i<80;i++){const x=(rnd()-.5)*95,z=(rnd()-.5)*78-10,s=.08+Math.pow(rnd(),4)*1.15;dummy.position.set(x,h(x,z)-.42,z);dummy.scale.set(s*(.8+rnd()),s*(.18+rnd()*.50),s*(.7+rnd()));dummy.rotation.set(rnd()*.5,rnd()*6.28,rnd()*.5);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);}
scene.add(rocks);
for(let i=0;i<8;i++){const x=(rnd()-.5)*135,z=-42-rnd()*30,s=1.1+rnd()*2.8;const m=new T.Mesh(rockGeo(),rockMat);m.position.set(x,s*.22-1,z);m.scale.set(s*(1.9+rnd()),s*.65,s*.7);m.rotation.y=rnd()*6;scene.add(m)}
// Only the monk is revised. Source mesh is authored in Blender and embedded at build time.
const monk=new T.Group();scene.add(monk);monk.scale.setScalar(1.33);
import monkMesh from './monk_mesh_v27.json';
const robeGeometry=new T.BufferGeometry();
robeGeometry.setAttribute('position',new T.Float32BufferAttribute(monkMesh.position,3));
robeGeometry.setIndex(monkMesh.index);robeGeometry.computeVertexNormals();
const cloth=new T.MeshStandardMaterial({color:0x223637,roughness:1,metalness:0,transparent:true,opacity:.83,depthWrite:true,alphaTest:.035,side:T.FrontSide});
cloth.onBeforeCompile=shader=>{
 shader.vertexShader='varying float vRobeHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRobeHeight=position.y;');
 shader.fragmentShader='varying float vRobeHeight;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a *= smoothstep(-.025,.30,vRobeHeight);\n#include <alphatest_fragment>');
};
const cloak=new T.Mesh(robeGeometry,cloth);cloak.name='MONK_CONTINUOUS_ROBE';monk.add(cloak);
const cloakRest=robeGeometry.attributes.position.array.slice();
let heroZ=-12.0,heroX=.60,drag=0,dragY=0,down=false,prevX=0,prevY=0,keys=new Set();
window.addEventListener('keydown',e=>{keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
canvas.addEventListener('pointerdown',e=>{down=true;prevX=e.clientX;prevY=e.clientY;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(down){drag=T.MathUtils.clamp(drag+(e.clientX-prevX)*.025,-7,7);dragY=T.MathUtils.clamp(dragY+(e.clientY-prevY)*.018,-2,4);prevX=e.clientX;prevY=e.clientY}});canvas.addEventListener('pointerup',()=>down=false);canvas.addEventListener('pointercancel',()=>down=false);
let mixer,hand,loaded=false;const loader=new GLTFLoader();
const raw=atob(document.querySelector('#model').textContent.trim());const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
loader.parse(bytes.buffer,'',g=>{hand=g.scene;hand.scale.setScalar(1.25);hand.position.set(.35,12.1,-35);scene.add(hand);mixer=new T.AnimationMixer(hand);if(g.animations.length)mixer.clipAction(g.animations[0]).play();loaded=true;status.textContent='';},e=>{status.textContent='GLB: '+e.message;});
let mist,rt;try{mist=createGiantMist({origin:new T.Vector3(-36,-1,-50),size:new T.Vector3(72,32,78),steps:24,density:.014,color:0x8abdb4,lightStrength:.30});scene.add(mist.mesh);rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});}catch(e){console.warn(e);}
let w=0,hg=0;function resize(){if(w===innerWidth&&hg===innerHeight)return;w=innerWidth;hg=innerHeight;renderer.setSize(w,hg,false);camera.aspect=w/hg;camera.updateProjectionMatrix();if(rt){const s=renderer.getDrawingBufferSize(new T.Vector2());rt.setSize(s.x,s.y);}}
let trace=null,traceFailed=false;let prev=performance.now(),time=0,slow=0,level=24;function frame(now){requestAnimationFrame(frame);if(trace){if(trace.samples<4)trace.renderSample();document.body.dataset.samples=String(trace.samples);if(trace.samples>=1&&!document.body.dataset.ptReady){document.body.dataset.ptReady='1';console.info('PATH_TRACE_SAMPLE',trace.samples);}if(trace.samples>=4){console.info('PATH_TRACE_COMPLETE',trace.samples);document.body.dataset.ptComplete='1';trace.pausePathTracing=true;}return;}const dt=Math.min(.05,(now-prev)/1000);prev=now;time+=dt;resize();
 const mov=(keys.has('KeyW')||keys.has('ArrowUp')?-1:0)+(keys.has('KeyS')||keys.has('ArrowDown')?1:0);const side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)+(keys.has('KeyA')||keys.has('ArrowLeft')?-1:0);
 heroZ=T.MathUtils.clamp(heroZ+mov*dt*2.5,-18,4);heroX=T.MathUtils.clamp(heroX+side*dt*2.5,-5,5);monk.position.set(heroX,h(heroX,heroZ)-.22,heroZ);if(mov||side)monk.rotation.y=Math.atan2(-side,-mov);else monk.rotation.y=0;
 // Cloth breathes gently; stride motion is visible only on user input. No exposed head or boots.
 const mp=new URLSearchParams(location.search).get('monkPhase');const clothTime=mp===null?time:Math.max(0,Number(mp)||0);
 const cp=cloak.geometry.attributes.position;
 for(let i=0;i<cp.count;i++){
  const k=i*3,x=cloakRest[k],y=cloakRest[k+1],z=cloakRest[k+2],u=T.MathUtils.clamp(y/1.735,0,1),hem=(1-u)**2,shoulder=Math.sin(Math.PI*u)**2;
  const stride=(mov||side)?Math.sin(time*8):0;
  const breath=.012*Math.sin(clothTime*1.65)*shoulder;
  cp.setXYZ(i,x*(1+breath)+hem*(.023*Math.sin(clothTime*1.5+z*8)+.028*stride),y+shoulder*.006*Math.sin(clothTime*1.65),z*(1+breath)+hem*(.025*Math.sin(clothTime*1.9+x*8)+.045*stride));
 }
 cp.needsUpdate=true;
 mixer?.update(dt);if(hand){const phase=new URLSearchParams(location.search).get("phase");const motionT=phase===null?time%14:T.MathUtils.clamp(Number(phase)||0,0,13.9);const u=T.MathUtils.smoothstep(motionT,0,6);const leave=T.MathUtils.smoothstep(motionT,10,14);const reach=u*(1-leave);hand.position.y=13.0+.3*Math.sin(time*.65);hand.position.z=-26+22*reach;hand.rotation.z=-.075+.018*Math.sin(time*.62);}
 const narrow=camera.aspect<.8;const dist=narrow?34:31;camera.position.set(drag,2.5+dragY,dist);camera.lookAt(.15,10.0,-5);sky.position.copy(camera.position);
 if(loaded&&!traceFailed){try{
 scene.remove(sky);if(mist){mist.dispose();rt?.dispose();mist=null;rt=null;}scene.fog=null;
 scene.background=new T.Color(0x86b7ad);
 const env=new GradientEquirectTexture();env.topColor.set(0x9cc7c0);env.bottomColor.set(0x1d3035);env.update();scene.environment=env;
 cloth.transparent=false;cloth.opacity=1;cloth.alphaTest=0;cloth.onBeforeCompile=()=>{};
 scene.updateMatrixWorld(true);
 const list=[];scene.traverse(o=>{if(o.isInstancedMesh)list.push(o);});
 for(const o of list){const m=new T.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const copy=new T.Mesh(o.geometry,o.material);copy.matrix.copy(o.matrixWorld).multiply(m);copy.matrixAutoUpdate=false;scene.add(copy);}o.removeFromParent();}
 trace=new WebGLPathTracer(renderer);trace.bounces=2;trace.renderScale=.25;trace.textureSize.set(64,64);trace.tiles.set(1,1);trace.rasterizeScene=false;trace.renderDelay=0;trace.minSamples=1;trace.renderDelay=0;trace.fadeDuration=0;trace.stableNoise=true;trace.setScene(scene,camera);trace.renderSample();return;
 }catch(e){traceFailed=true;trace?.dispose();trace=null;console.warn('PATH_TRACE_FAILED',e);}}
 if(mist){try{slow=dt>.034?slow+dt:Math.max(0,slow-dt*.45);if(slow>4){slow=0;if(level===24){level=16;mist.setSteps(16);}else{mist.dispose();rt.dispose();mist=null;}}if(mist){mist.mesh.visible=false;renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);mist.update(time,rt.depthTexture,camera);}}catch(e){console.warn('mist fallback',e);renderer.setRenderTarget(null);mist?.dispose();rt?.dispose();mist=null;}}
 renderer.render(scene,camera);if(loaded)document.body.dataset.ready='true';}
requestAnimationFrame(frame);
