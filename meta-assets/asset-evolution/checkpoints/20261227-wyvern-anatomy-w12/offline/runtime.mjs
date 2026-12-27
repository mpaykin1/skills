import {decompress as unzstd} from '../../w8/tools/esbuild-local/node_modules/fzstd/esm/index.mjs';
import {hydrateHornJSON} from '../../w9/hydrate_horn.mjs';import {hydrateScuteJSON} from '../../w10/hydrate_scute.mjs';
import * as THREE from '../../qa/three/build/three.module.js';
import {GLTFLoader} from '../../qa/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../qa/meshopt_decoder.mjs';
import {hydrateHideJSON} from '../hydrate_hide.mjs';
const DATA=window.EMBEDDED_MODEL;
const base64=s=>{const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b};
async function unzip(s){return new Uint8Array(await new Response(new Blob([base64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);const scene=new THREE.Scene();scene.background=new THREE.Color(0x303840);scene.add(new THREE.HemisphereLight(0xd3e8ff,0x44352b,2.2));const l=new THREE.DirectionalLight(0xffe2bd,3);l.position.set(5,10,7);scene.add(l);const b=new THREE.DirectionalLight(0x8ebcff,1.6);b.position.set(-7,5,-5);scene.add(b);
const camera=new THREE.PerspectiveCamera(37,1,.001,1000),clock=new THREE.Clock();let model,mixer,center,rad=1,theta=.85,phi=.36,zoom=1.75,drag=false,x=0,y=0,pinch=0;
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()}addEventListener('resize',()=>requestAnimationFrame(()=>{resize();if(paused&&model)draw()}));resize();
const points=new Map();renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);drag=true;x=e.clientX;y=e.clientY;});renderer.domElement.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2){const [a,b]=points.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoom=Math.max(1,Math.min(5,zoom*pinch/d));pinch=d;}else{theta+=(e.clientX-x)*.008;phi=Math.max(-.7,Math.min(1.2,phi+(e.clientY-y)*.005));x=e.clientX;y=e.clientY;}});const up=e=>{points.delete(e.pointerId);pinch=0;drag=points.size>0};renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(1,Math.min(5,zoom*Math.exp(e.deltaY*.001)))},{passive:false});
const state=window.testState={textureReady:false,modelReady:false,frames:0,errors:[],clips:[],modelTris:0,generatedMaps:0};
let paused=location.hash==='#qa',clips=[];function draw(){if(!model){renderer.clear();return}camera.position.copy(center).add(new THREE.Vector3(Math.cos(theta),phi,Math.sin(theta)).normalize().multiplyScalar(rad*zoom*Math.max(1,.85/camera.aspect)));camera.lookAt(center);renderer.render(scene,camera);state.frames++}
function tick(){requestAnimationFrame(tick);const dt=Math.min(.05,clock.getDelta());if(model&&!paused){if(!drag)theta+=dt*.08;mixer?.update(dt);draw()}else if(!model&&!paused)renderer.clear()}tick();
window.testPause=()=>{paused=true};window.testPose=(name,t,angle=.85,distance=1.75)=>{paused=true;const c=clips.find(x=>x.name===name);if(!c)throw Error('unknown source clip');mixer.stopAllAction();mixer.clipAction(c).reset().play();mixer.setTime(t);theta=angle;zoom=distance;model.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update()});draw();return {frames:state.frames,clip:name,time:t}};window.testRender=()=>{resize();draw();return state.frames};window.testInspectState=()=>({theta,phi,zoom,aspect:camera.aspect});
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

async function generateHideInWorker(){
 const code=await new TextDecoder().decode(await unzip(DATA.hideWorkerGz));const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));const w=new Worker(url);
 try{return await new Promise((resolve,reject)=>{w.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data);w.onerror=e=>reject(Error(e.message));const spec=base64(DATA.hideSpec),map=unzstd(base64(DATA.hideMap));w.postMessage({spec,map},[spec.buffer,map.buffer]);});}finally{w.terminate();URL.revokeObjectURL(url)}
}
async function start(){try{const [bin,jb]=await Promise.all([Promise.resolve(unzstd(base64(DATA.geometryZstd))),unzip(DATA.jsonGz),MeshoptDecoder.ready]);const j=JSON.parse(new TextDecoder().decode(jb));const [g,sc,hd]=await Promise.all([generateHornInWorker(),generateScuteInWorker(),generateHideInWorker()]);let h=hydrateHornJSON(j,bin,g.a);h=hydrateScuteJSON(h.j,h.bin,sc.a);h=hydrateHideJSON(h.j,h.bin,hd.a);state.hideGenerated={vertices:hd.a.positions.length/3,attributes:Object.keys(hd.a),ms:hd.ms};state.scuteGenerated={vertices:sc.a.positions.length/3,attributes:Object.keys(sc.a),ms:sc.ms};state.hornGenerated={vertices:g.a.positions.length/3,attributes:Object.keys(g.a),ms:g.ms};const url=URL.createObjectURL(new Blob([h.bin],{type:'application/octet-stream'}));h.j.buffers[0].uri=url;
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(h.j),'');URL.revokeObjectURL(url);
 model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model);center=box.getCenter(new THREE.Vector3());rad=box.getSize(new THREE.Vector3()).length()/2;camera.near=rad/500;camera.far=rad*15;camera.updateProjectionMatrix();mixer=new THREE.AnimationMixer(model);
 clips=gltf.animations;state.clips=clips.map(x=>x.name);model.traverse(o=>{if(o.isMesh)state.modelTris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});let clip=gltf.animations.find(a=>a.name==='QuadWalk_InPlace');mixer.clipAction(clip).play();state.modelReady=true;await textures();state.textureReady=true;if(paused)draw();
 }catch(e){state.errors.push(e.message);console.error(e);document.body.dataset.error=e.message}}
start();
