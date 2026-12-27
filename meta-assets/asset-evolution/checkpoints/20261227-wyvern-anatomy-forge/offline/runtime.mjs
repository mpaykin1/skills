import {decompress as unzstd} from '../../w8/tools/esbuild-local/node_modules/fzstd/esm/index.mjs';
import {hydrateHornJSON} from '../../w9/hydrate_horn.mjs';import {hydrateScuteJSON} from '../../w10/hydrate_scute.mjs';
import * as THREE from '../../qa/three/build/three.module.js';
import {GLTFLoader} from '../../qa/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../qa/meshopt_decoder.mjs';
import { createAnatomyForge, profiles } from '../anatomy.mjs';
const DATA=window.EMBEDDED_MODEL;
const base64=s=>{const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b};
async function unzip(s){return new Uint8Array(await new Response(new Blob([base64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);const scene=new THREE.Scene();scene.background=new THREE.Color(0x303840);scene.add(new THREE.HemisphereLight(0xd3e8ff,0x44352b,2.2));const l=new THREE.DirectionalLight(0xffe2bd,3);l.position.set(5,10,7);scene.add(l);const b=new THREE.DirectionalLight(0x8ebcff,1.6);b.position.set(-7,5,-5);scene.add(b);
const camera=new THREE.PerspectiveCamera(37,1,.001,1000),clock=new THREE.Clock();let model,mixer,center,rad=1,theta=.85,phi=.36,zoom=2.7,drag=false,x=0,y=0,pinch=0;let anatomy,elapsed=0,segment=-1,role='full',manual=false,heldRole=null,down=null,gestureMoved=false,profileIndex=0;const roles=['full','claw','iris','tooth','tail'];const focusViews={full:[1.1,.4,1.2,0],claw:[-1,.32,.25,5],iris:[-1,.08,-.40,1.65],tooth:[-1,.02,-.22,5.1],tail:[.05,1,.18,11.5]};
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const points=new Map();renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);drag=true;x=e.clientX;y=e.clientY;if(points.size===1){down=[x,y,performance.now()];gestureMoved=false;}else gestureMoved=true;});renderer.domElement.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){gestureMoved=true;manual=true;heldRole=role}points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2){const [a,b]=points.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoom=Math.max(.5,Math.min(6,zoom*pinch/d));pinch=d;}else{theta+=(e.clientX-x)*.008;phi=Math.max(-1.28,Math.min(1.28,phi+(e.clientY-y)*.005));x=e.clientX;y=e.clientY;}});const up=e=>{points.delete(e.pointerId);pinch=0;drag=points.size>0;if(!drag&&down&&!gestureMoved&&performance.now()-down[2]<380){if(manual){manual=false;heldRole=null;segment=-1}else{manual=true;heldRole=role}}down=null;};renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();manual=true;heldRole=role;zoom=Math.max(.5,Math.min(6,zoom*Math.exp(e.deltaY*.001)))},{passive:false});
const state=window.testState={textureReady:false,modelReady:false,frames:0,errors:[],clips:[],modelTris:0,generatedMaps:0};
function selectRole(r){role=r;const d=focusViews[r];theta=Math.atan2(d[2],d[0]);phi=d[1];zoom=r==='full'?2.7:1}
function drawCamera(){const target=role==='full'?center:anatomy.worldFocus(role,96);const base=role==='full'?rad:focusViews[role][3];camera.position.copy(target).add(new THREE.Vector3(Math.cos(theta),phi,Math.sin(theta)).normalize().multiplyScalar(base*zoom));camera.lookAt(target);camera.near=Math.max(.004,base/400);camera.far=rad*15;camera.updateProjectionMatrix();renderer.render(scene,camera);}
function tick(){requestAnimationFrame(tick);const dt=Math.min(.05,clock.getDelta());if(model&&anatomy){mixer?.update(dt);if(!manual&&!drag){elapsed+=dt;const next=Math.floor(elapsed/6.5);if(next!==segment){segment=next;selectRole(roles[segment%roles.length]);const p=1+(Math.floor(segment/roles.length)+1)%3;if(profileIndex!==p){profileIndex=p;state.anatomy=anatomy.apply(profiles[p],733+p)}}else theta+=dt*.045;}else if(heldRole){role=heldRole}
 drawCamera();state.frames++;state.focus=role;state.manual=manual;
 }else{renderer.clear()}}tick();
function textures(){return new Promise(async(resolve,reject)=>{
 const code=await new TextDecoder().decode(await unzip(DATA.workerGz));const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));const w=new Worker(url);
 w.onmessage=e=>{if(e.data.error){w.terminate();URL.revokeObjectURL(url);reject(Error(e.data.error));return}
 const m=e.data;if(m.done){w.terminate();URL.revokeObjectURL(url);resolve();return}
 const make=(bytes,srgb)=>{const t=new THREE.DataTexture(bytes,m.size,m.size,THREE.RGBAFormat,THREE.UnsignedByteType);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};
 const maps=[make(m.normal,false),make(m.albedo,true),make(m.rough,false)],names=['Hide','Horn','Osteoderms','Sail'];model.traverse(o=>{if(o.isMesh&&o.material?.name===names[m.index]){[o.material.normalMap,o.material.map,o.material.roughnessMap]=maps;o.material.metalnessMap=maps[2];o.material.needsUpdate=true;}});state.generatedMaps+=3;
 };w.onerror=e=>{w.terminate();reject(new Error(e.message))};const seg=base64(DATA.vessels);w.postMessage({recipes:DATA.recipes,seg},[seg.buffer]);
})}

async function generateHornInWorker(){
 const code=await new TextDecoder().decode(await unzip(DATA.hornWorkerGz));const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));const w=new Worker(url);
 try{return await new Promise((resolve,reject)=>{w.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data);w.onerror=e=>reject(Error(e.message));const spec=base64(DATA.hornSpec),map=base64(DATA.hornMap);w.postMessage({spec,map},[spec.buffer,map.buffer]);});}finally{w.terminate();URL.revokeObjectURL(url)}
}

async function generateScuteInWorker(){
 const code=await new TextDecoder().decode(await unzip(DATA.scuteWorkerGz));const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));const w=new Worker(url);
 try{return await new Promise((resolve,reject)=>{w.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data);w.onerror=e=>reject(Error(e.message));const spec=base64(DATA.scuteSpec),map=base64(DATA.scuteMap);w.postMessage({spec,map},[spec.buffer,map.buffer]);});}finally{w.terminate();URL.revokeObjectURL(url)}
}

async function start(){try{const [bin,jb]=await Promise.all([Promise.resolve(unzstd(base64(DATA.geometryZstd))),unzip(DATA.jsonGz),MeshoptDecoder.ready]);const j=JSON.parse(new TextDecoder().decode(jb));const [g,sc]=await Promise.all([generateHornInWorker(),generateScuteInWorker()]);let h=hydrateHornJSON(j,bin,g.a);h=hydrateScuteJSON(h.j,h.bin,sc.a);state.scuteGenerated={vertices:sc.a.positions.length/3,attributes:Object.keys(sc.a),ms:sc.ms};state.hornGenerated={vertices:g.a.positions.length/3,attributes:Object.keys(g.a),ms:g.ms};const url=URL.createObjectURL(new Blob([h.bin],{type:'application/octet-stream'}));h.j.buffers[0].uri=url;
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(h.j),'');URL.revokeObjectURL(url);
 model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model);center=box.getCenter(new THREE.Vector3());rad=box.getSize(new THREE.Vector3()).length()/2;camera.near=rad/500;camera.far=rad*15;camera.updateProjectionMatrix();mixer=new THREE.AnimationMixer(model);
 const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(await new Response(new Blob([base64(DATA.anatomyRecipe)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())));anatomy=createAnatomyForge(THREE,model,spec);state.anatomySource={counts:anatomy.sourceCounts,classified:anatomy.classified,forwardDigitsEach:anatomy.hindForwardDigits};state.clips=gltf.animations.map(x=>x.name);model.traverse(o=>{if(o.isMesh)state.modelTris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});let clip=gltf.animations.find(a=>a.name==='QuadWalk_InPlace');mixer.clipAction(clip).play();selectRole('full');state.anatomy=anatomy.apply(profiles[2],735);profileIndex=2;state.modelReady=true;await textures();state.textureReady=true;
 }catch(e){state.errors.push(e.message);console.error(e);document.body.dataset.error=e.message}}
window.testFocus=(r,p=1)=>{if(!anatomy)throw Error('not ready');manual=true;heldRole=r;selectRole(r);state.anatomy=anatomy.apply(profiles[p],733+p);drawCamera();return state.anatomy};
start();
